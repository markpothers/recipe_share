#!/usr/bin/env python3
"""Replace the running emulator custom client's session token with an invalid marker.

Expo Go cannot be inspected this way. The custom client must already be logged in
as the disposable chef MaestroPasswordDec28. Prints only whether the replacement
stuck. Does not print the stored token.
"""

import base64
import json
import os
import socket
import struct
import sys
import urllib.request
from urllib.parse import urlparse

MARKER = "invalid-maestro-token"
DISPOSABLE_CHEF_ID = 45
INSPECTOR = "http://127.0.0.1:8081/json/list"


def evaluate(expression):
    targets = json.load(urllib.request.urlopen(INSPECTOR, timeout=5))
    target = next(
        (item for item in targets if item.get("title", "").startswith("com.recipe_share.recipe_share")),
        None,
    )
    if target is None:
        raise SystemExit("custom client inspector target is not connected")

    parsed = urlparse(target["webSocketDebuggerUrl"])
    path = parsed.path + (("?" + parsed.query) if parsed.query else "")
    key = base64.b64encode(os.urandom(16)).decode()
    request = (
        f"GET {path} HTTP/1.1\r\n"
        f"Host: {parsed.hostname}:{parsed.port}\r\n"
        "Upgrade: websocket\r\n"
        "Connection: Upgrade\r\n"
        "Origin: http://127.0.0.1:8081\r\n"
        f"Sec-WebSocket-Key: {key}\r\n"
        "Sec-WebSocket-Version: 13\r\n\r\n"
    )
    sock = socket.create_connection((parsed.hostname, parsed.port), timeout=8)
    sock.sendall(request.encode())
    buf = b""
    while b"\r\n\r\n" not in buf:
        chunk = sock.recv(1024)
        if not chunk:
            raise SystemExit("inspector handshake closed")
        buf += chunk
    pending = bytearray(buf.split(b"\r\n\r\n", 1)[1])

    def read_exact(count):
        while len(pending) < count:
            chunk = sock.recv(4096)
            if not chunk:
                raise EOFError
            pending.extend(chunk)
        out = bytes(pending[:count])
        del pending[:count]
        return out

    def send(payload_obj):
        payload = json.dumps(payload_obj).encode()
        mask = os.urandom(4)
        header = bytearray([0x81])
        length = len(payload)
        if length < 126:
            header.append(0x80 | length)
        else:
            header.append(0x80 | 126)
            header.extend(struct.pack("!H", length))
        header.extend(mask)
        sock.sendall(bytes(header) + bytes(byte ^ mask[i % 4] for i, byte in enumerate(payload)))

    def recv():
        first, second = read_exact(2)
        opcode = first & 0x0F
        length = second & 0x7F
        if length == 126:
            length = struct.unpack("!H", read_exact(2))[0]
        elif length == 127:
            length = struct.unpack("!Q", read_exact(8))[0]
        mask = read_exact(4) if second & 0x80 else None
        payload = bytearray(read_exact(length))
        if mask:
            for i in range(len(payload)):
                payload[i] ^= mask[i % 4]
        return opcode, bytes(payload)

    send(
        {
            "id": 1,
            "method": "Runtime.evaluate",
            "params": {"expression": expression, "returnByValue": True},
        }
    )
    sock.settimeout(15)
    while True:
        opcode, payload = recv()
        if opcode != 1:
            continue
        message = json.loads(payload.decode())
        if message.get("id") != 1:
            continue
        sock.close()
        result = message.get("result", {})
        if result.get("exceptionDetails"):
            raise SystemExit("inspector evaluate failed")
        return result.get("result", {}).get("value")


REPLACE = f"""
(() => {{
  const marker = {json.dumps(MARKER)};
  const options = {{ keychainAccessible: expo.modules.ExpoSecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY }};
  expo.modules.ExpoSecureStore.setValueWithKeySync(marker, 'token', options);
  const modules = globalThis.__r.getModules();
  let store = null;
  for (const mod of modules.values()) {{
    const exp = mod && mod.publicModule && mod.publicModule.exports;
    if (exp && exp.store && typeof exp.store.getState === 'function' && typeof exp.store.dispatch === 'function') {{
      if (exp.store.getState()?.root?.loggedInChef) {{
        store = exp.store;
        break;
      }}
    }}
  }}
  if (!store) return JSON.stringify({{ ok: false, reason: 'store' }});
  const chef = store.getState().root.loggedInChef;
  if (chef.id !== {DISPOSABLE_CHEF_ID}) return JSON.stringify({{ ok: false, reason: 'chef', chefId: chef.id }});
  store.dispatch({{
    type: 'root/updateLoggedInChef',
    payload: {{
      id: chef.id,
      e_mail: chef.e_mail,
      username: chef.username,
      auth_token: marker,
      image_url: chef.image_url,
      is_admin: chef.is_admin,
      is_member: chef.is_member,
    }},
  }});
  const stored = expo.modules.ExpoSecureStore.getValueWithKeySync('token', options);
  const memory = store.getState().root.loggedInChef.auth_token;
  return JSON.stringify({{
    ok: stored === marker && memory === marker,
    chefId: store.getState().root.loggedInChef.id,
    storedMatches: stored === marker,
    memoryMatches: memory === marker,
  }});
}})()
"""


def main():
    raw = evaluate(REPLACE)
    try:
        result = json.loads(raw)
    except (TypeError, json.JSONDecodeError):
        print("replacement unreadable")
        return 1
    print(
        "chef",
        result.get("chefId"),
        "stored",
        result.get("storedMatches"),
        "memory",
        result.get("memoryMatches"),
    )
    return 0 if result.get("ok") else 1


if __name__ == "__main__":
    sys.exit(main())
