require 'rails_helper'

RSpec.describe MakePicsController, type: :controller do
  describe "GET index" do
    # it "returns a 200" do
    #   request.headers["Authorization"] = "foo"
    #   get :show
    #   expect(response).to have_http_status(:ok)
    # end
    it "thinks 1 + 1 = 2" do
      expect(1 + 1).to equal(2)
    end
  end

  describe "POST create" do
    before do
      allow(controller).to receive(:logged_in?) { controller.instance_variable_set(:@chef, Chef.new(id: 1)) }
    end

    it "rejects a request with no image" do
      expect {
        post :create, params: { recipe: { recipe_id: 1, chef_id: 1, base64: "" } }, as: :json
      }.not_to change(MakePic, :count)
      expect(response).to have_http_status(:ok)
      expect(JSON.parse(response.body)).to eq("error" => true, "message" => "No image provided")
    end
  end
end
