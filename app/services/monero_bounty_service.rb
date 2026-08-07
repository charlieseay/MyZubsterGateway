require 'net/http'
require 'uri'
require 'json'

class MoneroBountyService
  # The URL of the external Monero Multisig Orchestration Service
  MONERO_SERVICE_URL = ENV.fetch('MONERO_MULTISIG_SERVICE_URL')
  MONERO_SERVICE_API_KEY = ENV.fetch('MONERO_MULTISIG_SERVICE_API_KEY')

  class MoneroServiceError < StandardError; end

  # Initiates a 2/3 multisig payment for a bounty.
  # This method assumes the external Monero Multisig Orchestration Service handles
  # the full multisig lifecycle, including coordinating with co-signers and eventual submission.
  # The GitHub application's role is to request the payment and track its status.
  #
  # @param bounty_id [Integer] The internal ID of the bounty.
  # @param amount [Float] The amount of Monero to pay.
  # @param recipient_address [String] The Monero address of the bounty recipient.
  # @param required_signers [Integer] The number of required signatures (e.g., 2 for a 2/3 setup).
  # @param total_signers [Integer] The total number of signers (e.g., 3 for a 2/3 setup).
  # @return [Hash] A hash containing the payment ID from the Monero service and initial status.
  # @raise [MoneroServiceError] If the external service returns an error or is unreachable.
  def self.initiate_multisig_payment(bounty_id:, amount:, recipient_address:, required_signers: 2, total_signers: 3)
    uri = URI("#{MONERO_SERVICE_URL}/api/v1/payments/initiate_multisig")
    headers = {
      'Content-Type' => 'application/json',
      'Authorization' => "Bearer #{MONERO_SERVICE_API_KEY}"
    }
    body = {
      bounty_id: bounty_id,
      amount: amount,
      recipient_address: recipient_address,
      required_signers: required_signers,
      total_signers: total_signers,
      # A callback URL for the Monero service to notify the GitHub app about payment status changes.
      callback_url: "#{ENV.fetch('GITHUB_APP_BASE_URL')}/api/monero_payment_callback/#{bounty_id}"
    }.to_json

    response = Net::HTTP.post(uri, body, headers)
    handle_response(response)
  rescue StandardError => e
    Rails.logger.error("Failed to initiate Monero multisig payment for bounty #{bounty_id}: #{e.message}")
    raise MoneroServiceError, "Failed to connect to Monero service: #{e.message}"
  end

  # Retrieves the current status of a Monero multisig payment.
  #
  # @param bounty_id [Integer] The internal ID of the bounty.
  # @return [Hash] A hash containing the payment status and other relevant details from the Monero service.
  # @raise [MoneroServiceError] If the external service returns an error or is unreachable.
  def self.get_payment_status(bounty_id:)
    uri = URI("#{MONERO_SERVICE_URL}/api/v1/payments/#{bounty_id}/status")
    request = Net::HTTP::Get.new(uri)
    request['Authorization'] = "Bearer #{MONERO_SERVICE_API_KEY}"
    
    response = Net::HTTP.start(uri.hostname, uri.port, use_ssl: uri.scheme == 'https') do |http|
      http.request(request)
    end
    handle_response(response)
  rescue StandardError => e
    Rails.logger.error("Failed to get Monero multisig payment status for bounty #{bounty_id}: #{e.message}")
    raise MoneroServiceError, "Failed to connect to Monero service: #{e.message}"
  end

  private

  # Handles the HTTP response from the external Monero service.
  def self.handle_response(response)
    unless response.is_a?(Net::HTTPSuccess)
      error_message = "Monero service error: #{response.code} - #{response.body}"
      Rails.logger.error(error_message)
      raise MoneroServiceError, error_message
    end
    JSON.parse(response.body)
  rescue JSON::ParserError
    Rails.logger.error("Monero service returned invalid JSON: #{response.body}")
    raise MoneroServiceError, "Monero service returned invalid JSON."
  end
end
