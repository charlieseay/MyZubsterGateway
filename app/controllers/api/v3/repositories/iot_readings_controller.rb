
# This controller handles API requests for creating IoT readings associated with a repository.
# It assumes a `Repository` model with `has_many :iot_readings` and an `IoTReading` model
# with `belongs_to :repository`, `payload: :jsonb`, and `recorded_at: :datetime`.
# Authentication and base controller setup are assumed to be handled by Api::V3::BaseController.
module Api
  module V3
    module Repositories
      class IotReadingsController < Api::V3::BaseController
        before_action :authenticate_user! # Assumes a method to ensure user is logged in via PAT/OAuth
        before_action :set_repository
        before_action :authorize_repository_access! # Assumes a method to check user permissions

        # POST /api/v3/repos/:owner/:repo/iot_readings
        # Payload example: { "iot_reading": { "payload": { "temperature": 25.5, "humidity": 60 } } }
        def create
          # Safely extract the payload, ensuring it's a hash for JSONB storage.
          # Rails automatically parses JSON body into params if Content-Type is application/json.
          json_payload_param = params.require(:iot_reading).fetch(:payload)

          unless json_payload_param.is_a?(Hash)
            render json: { error: 'Payload must be a valid JSON object.' }, status: :unprocessable_entity
            return
          end

          iot_reading = @repository.iot_readings.new(
            payload: json_payload_param,
            recorded_at: Time.current # Record timestamp on the server side
          )

          if iot_reading.save
            render json: iot_reading, status: :created
          else
            render json: { errors: iot_reading.errors.full_messages }, status: :unprocessable_entity
          end
        end

        private

        def set_repository
          # Assumes a Repository model with a `find_by_full_name` method
          @repository = Repository.find_by_full_name(params[:owner], params[:repo])
          render json: { error: 'Repository not found.' }, status: :not_found unless @repository
        end

        def authorize_repository_access!
          # Placeholder for GitHub's authorization logic.
          # Assumes `current_user` is available and has a method to check push access.
          unless current_user && current_user.can_push_to_repository?(@repository)
            render json: { error: 'You do not have permission to add IoT readings to this repository.' }, status: :forbidden
          end
        end
      end
    end
  end
end
