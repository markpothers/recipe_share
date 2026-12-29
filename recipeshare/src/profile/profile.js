import { AlertPopup, OfflineMessage, PicSourceChooser, SpinachAppContainer } from "../components";
import { destroyChef, getChefDetails } from "../fetches";
import { responsiveFontSize, responsiveHeight, responsiveWidth } from "react-native-responsive-dimensions"; //eslint-disable-line no-unused-vars
import { setAuthBootstrapState, storeChefDetails, storeNewFollowers, updateNewUserDetails } from "../redux";

import AppHeaderRight from "../navigation/appHeaderRight";
import ChefDetailsCard from "../chefDetails/ChefDetailsCard";
import ChefEditor from "./chefEditor";
import DeleteChefOption from "./deleteChefOption";
import DynamicMenu from "../dynamicMenu/DynamicMenu";
import NetInfo from "@react-native-community/netinfo"; //5ms
import React from "react";
import { clearPersistedSession } from "../auxFunctions/authSessionStorage";
import { centralStyles } from "../centralStyleSheet"; //eslint-disable-line no-unused-vars
import { connect } from "react-redux";

// import { getDatabaseBackup } from '../fetches/getDatabaseBackup'
// import { getDatabaseRestore } from '../fetches/getDatabaseRestore'

NetInfo.configure({ reachabilityShortTimeout: 5 });

const mapStateToProps = (state) => ({
	loggedInChef: state.root.loggedInChef,
	chef_details: state.root.chef_details,
	imageBase64: state.root.newUserDetails.image_url,
	stayingLoggedIn: state.root.stayLoggedIn,
});

const mapDispatchToProps = {
	storeChefDetails: (chef_details) => {
		return (dispatch) => {
			// dispatch({ type: "STORE_CHEF_DETAILS", chefID: `chef${chef_details.chef.id}`, chef_details: chef_details });
			dispatch(storeChefDetails({ chefID: `chef${chef_details.chef.id}`, chef_details: chef_details }));
		};
	},
	storeNewFollowers: (followee_id, followers) => {
		return (dispatch) => {
			// dispatch({ type: "STORE_NEW_FOLLOWERS", chefID: `chef${followee_id}`, followers: followers });
			dispatch(storeNewFollowers({ chefID: `chef${followee_id}`, followers: followers }));
		};
	},
	setAuthBootstrapState,
	saveChefDetails: (parameter, content) => {
		return (dispatch) => {
			// dispatch({ type: "UPDATE_NEW_USER_DETAILS", parameter: parameter, content: content });
			dispatch(updateNewUserDetails({ parameter: parameter, content: content }));
		};
	},
};

export default connect(
	mapStateToProps,
	mapDispatchToProps
)(
	class Profile extends React.Component {
		state = {
			awaitingServer: false,
			editingChef: false,
			choosingPicture: false,
			deleteChefOptionVisible: false,
			renderOfflineMessage: false,
			offlineDiagnostics: "",
			imageFileUri: "",
			chefUpdatedMessageShowing: false,
			headerButtons: null,
			dynamicMenuShowing: false,
			areYouSureDeleteEverythingMessageShowing: false,
			areYouSureLeaveRecipesMessageShowing: false,
		};

		generateHeaderButtonList = async () => {
			let headerButtons = [
				{
					icon: "food",
					text: "Create new recipe",
					action: () => {
						this.setState({ dynamicMenuShowing: false }, () => {
							this.props.navigation.navigate("NewRecipe");
						});
					},
				},
				{
					icon: "playlist-edit",
					text: "Edit Profile",
					action: () => {
						this.setState({ dynamicMenuShowing: false }, this.editingChef);
					},
				},
				{
					icon: "trash-can-outline",
					text: "Delete Profile",
					action: () => {
						this.setState({ dynamicMenuShowing: false }, this.showDeleteChefOption);
					},
				},
				{
					icon: "information-outline",
					text: "About",
					action: () => {
						this.setState({ dynamicMenuShowing: false }, () => {
							this.props.navigation.navigate("About");
						});
					},
				},
			];
			this.setState({ headerButtons: headerButtons });
		};

		renderDynamicMenu = () => {
			return (
				<DynamicMenu
					buttons={this.state.headerButtons}
					closeDynamicMenu={() => this.setState({ dynamicMenuShowing: false })}
				/>
			);
		};

		addDynamicMenuButtonsToHeader = () => {
			this.props.navigation.setOptions({
				headerRight: Object.assign(
					() => (
						<AppHeaderRight
							buttonAction={() => this.setState({ dynamicMenuShowing: true })}
							accessibilityLabel={"Open action menu"}
						/>
					),
					{ displayName: "HeaderRight" }
				),
			});
		};

		signOutInvalidSession = async () => {
			await clearPersistedSession();
			this.props.setAuthBootstrapState({ loaded: true, loggedIn: false });
		};

		logoutRequested = () => Boolean(this.props.route.params?.logout);

		componentDidMount = async () => {
			if (this.logoutRequested()) {
				await this.signOutInvalidSession();
				return;
			}
			await this.generateHeaderButtonList();
			this.addDynamicMenuButtonsToHeader();
			this.fetchChefDetails();
			this.props.navigation.addListener("focus", this.respondToFocus);
			this.setState({ image: this.props.imageBase64 });
		};

		// Profile stays mounted in the drawer, so a later invalid-token navigation
		// only updates route params and never re-runs componentDidMount.
		componentDidUpdate = async (prevProps) => {
			if (this.logoutRequested() && !prevProps.route.params?.logout) {
				await this.signOutInvalidSession();
			}
		};

		componentWillUnmount = () => {
			this.props.navigation.removeListener("focus", this.respondToFocus);
		};

		respondToFocus = async () => {
			if (this.logoutRequested()) {
				await this.signOutInvalidSession();
				return;
			}
			await this.fetchChefDetails();
		};

		fetchChefDetails = async () => {
			if (this.logoutRequested()) {
				return;
			}
			let netInfoState = await NetInfo.fetch();
			if (netInfoState.isConnected) {
				this.setState({ awaitingServer: true }, async () => {
					try {
						const chef_details = await getChefDetails(
							this.props.loggedInChef.id,
							this.props.loggedInChef.auth_token
						);
						if (chef_details) {
							this.props.storeChefDetails(chef_details);
						}
					} catch (e) {
						if (e && e.name === "Logout") {
							await this.signOutInvalidSession();
							return;
						}
						this.setState({ renderOfflineMessage: true, offlineDiagnostics: e });
					}
					this.setState({ awaitingServer: false });
				});
			} else {
				this.setState({ renderOfflineMessage: true, offlineDiagnostics: netInfoState });
			}
		};

		editingChef = async () => {
			let netInfoState = await NetInfo.fetch();
			if (netInfoState.isConnected) {
				this.setState({ editingChef: true });
			} else {
				this.setState({ renderOfflineMessage: true, offlineDiagnostics: netInfoState });
			}
		};

		chefUpdated = (chefChanged) => {
			this.setState(
				{
					editingChef: false,
					awaitingServer: false,
				},
				async () => {
					if (chefChanged) {
						await this.fetchChefDetails();
						this.setState({ chefUpdatedMessageShowing: true });
					}
				}
			);
		};

		showDeleteChefOption = () => {
			this.setState({
				deleteChefOptionVisible: true,
				editingChef: false,
			});
		};

		closeDeleteChefOption = () => {
			this.setState({
				deleteChefOptionVisible: false,
				// editingChef: true
			});
		};

		renderDeleteChefOption = () => {
			return (
				<DeleteChefOption
					// deleteAndLeaveRecipes={this.deleteAndLeaveRecipes}
					deleteEverything={() =>
						this.setState({
							deleteChefOptionVisible: false,
							areYouSureDeleteEverythingMessageShowing: true,
						})
					}
					leaveRecipes={() =>
						this.setState({
							deleteChefOptionVisible: false,
							areYouSureLeaveRecipesMessageShowing: true,
						})
					}
					closeDeleteChefOption={() => this.setState({ deleteChefOptionVisible: false })}
				/>
			);
		};

		choosePicture = () => {
			this.setState({
				choosingPicture: true,
				editingChef: false,
			});
		};

		sourceChosen = () => {
			this.setState(
				{
					choosingPicture: false,
					editingChef: true,
				},
				() => {
					this.props.saveChefDetails("image_url", this.state.imageFileUri);
				}
			);
		};

		saveImage = async (image) => {
			if (image.uri == "") {
				this.setState({ imageFileUri: "DELETED" });
			} else if (image.canceled === false) {
				this.setState({ imageFileUri: image.uri });
			}
		};

		cancelChooseImage = () => {
			this.setState({ imageFileUri: "" }, this.sourceChosen);
		};

		renderPictureChooser = () => {
			let imageSource = "";
			if (this.state.imageFileUri == "DELETED") {
				imageSource = "";
			} else if (this.state.imageFileUri != "DELETED" && this.state.imageFileUri != "") {
				imageSource = this.state.imageFileUri;
			} else if (
				typeof this.props.chef_details[`chef${this.props.loggedInChef.id}`].chef == "object" &&
				this.props.chef_details[`chef${this.props.loggedInChef.id}`].chef.image_url?.length > 0
			) {
				imageSource = this.props.chef_details[`chef${this.props.loggedInChef.id}`].chef.image_url;
			}
			return (
				<PicSourceChooser
					saveImage={this.saveImage}
					sourceChosen={this.sourceChosen}
					key={"pic-chooser"}
					imageSource={imageSource}
					originalImage={imageSource}
					cancelChooseImage={this.cancelChooseImage}
				/>
			);
		};

		renderChefEditor = () => {
			const chef_details = this.props.chef_details[`chef${this.props.loggedInChef.id}`];
			return (
				<ChefEditor
					editingChef={this.editingChef}
					{...chef_details}
					chefUpdated={this.chefUpdated}
					deleteChefAccount={this.deleteChefAccount}
					closeDeleteChefOption={this.closeDeleteChefOption}
					showDeleteChefOption={this.showDeleteChefOption}
					choosePicture={this.choosePicture}
					isAwaitingServer={this.isAwaitingServer}
					stayingLoggedIn={this.props.stayingLoggedIn}
					imageFileUri={this.state.imageFileUri}
				/>
			);
		};

		isAwaitingServer = (isAwaitingServer) => this.setState({ awaitingServer: isAwaitingServer });

		deleteChefAccount = async (deleteRecipes) => {
			let netInfoState = await NetInfo.fetch();
			if (netInfoState.isConnected) {
				const chef = this.props.loggedInChef;
				const deletedChef = await destroyChef(chef.auth_token, chef.id, deleteRecipes);
				if (deletedChef) {
					await clearPersistedSession();
					this.props.setAuthBootstrapState({ loaded: true, loggedIn: false });
				}
			} else {
				this.setState({ renderOfflineMessage: true, offlineDiagnostics: netInfoState });
			}
		};

		renderChefUpdatedAlertPopup = () => {
			return (
				<AlertPopup
					// close={() => this.setState({ chefUpdatedMessageShowing: false })}
					title={"Your profile has been updated"}
					yesText={"Ok"}
					onYes={() => this.setState({ chefUpdatedMessageShowing: false })}
				/>
			);
		};

		renderAreYouSureDeleteEverythingAlertPopup = () => {
			return (
				<AlertPopup
					close={() => this.setState({ areYouSureDeleteEverythingMessageShowing: false })}
					title={"Last Chance! Are you sure you close your account?"}
					onYes={() => this.deleteChefAccount(true)}
				/>
			);
		};

		renderAreYouSureLeaveRecipesAlertPopup = () => {
			return (
				<AlertPopup
					close={() => this.setState({ areYouSureLeaveRecipesMessageShowing: false })}
					title={"Last Chance! Are you sure you close your account?"}
					onYes={() => this.deleteChefAccount(false)}
				/>
			);
		};

		// manualBackupDatabase = async () => {
		// 	const confirmation = await getDatabaseBackup(this.props.loggedInChef.auth_token, "manual")
		// 	confirmation ? console.log("database manually backed up") : console.log("database backup failed or not permitted")
		// }

		// autoBackupDatabase = async () => {
		// 	const confirmation = await getDatabaseBackup(this.props.loggedInChef.auth_token, "auto")
		// 	confirmation ? console.log("database auto backup cycle started") : console.log("database auto backup cycle failed or not permitted")
		// }

		// autoBackupDatabaseStop = async() => {
		//   const confirmation = await getDatabaseBackup(this.props.loggedInChef.auth_token, "stop")
		//   confirmation ? console.log("database auto backup cycle stopped") : console.log("database auto backup stop failed or not permitted")
		// }

		// restorePrimaryDatabase = async () => {
		// 	const confirmation = await getDatabaseRestore(this.props.loggedInChef.auth_token, "primary")
		// 	confirmation ? console.log("database restored from primary backup") : console.log("primary backup restore failed or not permitted")
		// }

		// restoreSecondaryDatabase = async () => {
		// 	const confirmation = await getDatabaseRestore(this.props.loggedInChef.auth_token, "secondary")
		// 	confirmation ? console.log("database restored from secondary backup") : console.log("secondary backup restore failed or not permitted")
		// }

		// renderDatabaseButtons = () => {
		// 	return (
		// 		<React.Fragment>
		// 			<TouchableOpacity style={styles.dbManualBackupButton} activeOpacity={0.7} onPress={this.manualBackupDatabase}>
		// 				<Icon name='database-plus' size={responsiveHeight(3.5)} style={styles.filterIcon} />
		// 			</TouchableOpacity>
		// 			<TouchableOpacity style={styles.dbAutoBackupButton} activeOpacity={0.7} onPress={this.autoBackupDatabase}>
		// 				<Icon name='database-refresh' size={responsiveHeight(3.5)} style={styles.filterIcon} />
		// 			</TouchableOpacity>
		// 			{/* <TouchableOpacity style={styles.dbAutoBackupStopButton} activeOpacity={0.7} onPress={this.autoBackupDatabaseStop}>
		//         <Icon name='database-remove' size={responsiveHeight(3.5)} style={styles.filterIcon}/>
		//       </TouchableOpacity> */}
		// 			<TouchableOpacity style={styles.dbPrimaryRestoreButton} activeOpacity={0.7} onPress={this.restorePrimaryDatabase}>
		// 				<Icon name='database-export' size={responsiveHeight(3.5)} style={styles.filterIcon} />
		// 			</TouchableOpacity>
		// 			<TouchableOpacity style={styles.dbSecondaryRestoreButton} activeOpacity={0.7} onPress={this.restoreSecondaryDatabase}>
		// 				<Icon name='database-import' size={responsiveHeight(3.5)} style={styles.filterIcon} />
		// 			</TouchableOpacity>
		// 		</React.Fragment>

		// 	)
		// }

		render() {
			if (this.props.chef_details[`chef${this.props.loggedInChef.id}`] !== undefined) {
				const chef_details = this.props.chef_details[`chef${this.props.loggedInChef.id}`];
				// console.log(chef_details.chef)
				return (
					<SpinachAppContainer awaitingServer={this.state.awaitingServer} scrollingEnabled={true}>
						{this.state.renderOfflineMessage && (
							<OfflineMessage
								message={`Sorry, can't do that right now.${"\n"}You appear to be offline.`}
								topOffset={"10%"}
								clearOfflineMessage={() => this.setState({ renderOfflineMessage: false })}
								diagnostics={this.props.loggedInChef.is_admin ? this.state.offlineDiagnostics : null}
							/>
						)}
						{this.state.dynamicMenuShowing && this.renderDynamicMenu()}
						{this.state.chefUpdatedMessageShowing && this.renderChefUpdatedAlertPopup()}
						{this.state.editingChef && this.renderChefEditor()}
						{/* {this.props.loggedInChef.is_admin ? this.renderDatabaseButtons() : null} */}
						{this.state.choosingPicture && this.renderPictureChooser()}
						{this.state.deleteChefOptionVisible && this.renderDeleteChefOption()}
						{this.state.areYouSureDeleteEverythingMessageShowing &&
							this.renderAreYouSureDeleteEverythingAlertPopup()}
						{this.state.areYouSureLeaveRecipesMessageShowing &&
							this.renderAreYouSureLeaveRecipesAlertPopup()}
						<ChefDetailsCard
							{...chef_details}
							email={chef_details.chef.email}
							image_url={chef_details.chef.image_url}
						/>
					</SpinachAppContainer>
				);
			} else {
				return <SpinachAppContainer awaitingServer={this.state.awaitingServer}></SpinachAppContainer>;
			}
		}
	}
);
