import * as assert from '@barchart/common-js/lang/assert.js';
import Disposable from '@barchart/common-js/lang/Disposable.js';
import Enum from '@barchart/common-js/lang/Enum.js';

import EndpointBuilder from '@barchart/common-js/api/http/builders/EndpointBuilder.js';
import ErrorInterceptor from '@barchart/common-js/api/http/interceptors/ErrorInterceptor.js';
import Gateway from '@barchart/common-js/api/http/Gateway.js';
import ProtocolType from '@barchart/common-js/api/http/definitions/ProtocolType.js';
import RequestInterceptor from '@barchart/common-js/api/http/interceptors/RequestInterceptor.js';
import ResponseInterceptor from '@barchart/common-js/api/http/interceptors/ResponseInterceptor.js';
import VerbType from '@barchart/common-js/api/http/definitions/VerbType.js';

import EventJobSchema from '@barchart/events-api-common/data/serialization/EventJobSchema.js';

import Configuration from '../common/Configuration.js';

/**
 * A **central component of the SDK** which is responsible for requesting a new
 * usage statistic report, checking on report progress, and downloading the
 * report when completed.
 *
 * @public
 * @exported
 * @extends {Disposable}
 * @param {String} protocol - The protocol to use (either HTTP or HTTPS).
 * @param {String} host - The host name of the Events web service.
 * @param {Number} port - The TCP port number of the Events web service.
 * @param {Schema.ReportCredentials} credentials - The credentials for authenticate.
 */
export default class ReportGateway extends Disposable {
	constructor(protocol, host, port, credentials) {
		super();

		assert.argumentIsRequired(protocol, 'protocol', String);
		assert.argumentIsRequired(host, 'host', String);
		assert.argumentIsRequired(port, 'port', Number);
		assert.argumentIsRequired(credentials, 'credentials', Object);
		assert.argumentIsRequired(credentials.username, 'credentials.username', String, 'String');
		assert.argumentIsRequired(credentials.password, 'credentials.password', String, 'String');

		this._started = false;

		const protocolType = Enum.fromCode(ProtocolType, protocol.toUpperCase());

		this._startReportEndpoint = EndpointBuilder.for('start-report', 'start report')
			.withVerb(VerbType.POST)
			.withProtocol(protocolType)
			.withHost(host)
			.withPort(port)
			.withPathBuilder((pb) => {
				pb.withLiteralParameter('reports', 'reports');
			})
			.withBody('filter and output')
			.withBasicAuthentication(credentials.username, credentials.password)
			.withRequestInterceptor(RequestInterceptor.PLAIN_TEXT_RESPONSE)
			.withResponseInterceptor(responseInterceptorForReportStartDeserialization)
			.withErrorInterceptor(ErrorInterceptor.GENERAL)
			.endpoint;

		this._getReportAvailabilityEndpoint = EndpointBuilder.for('get-report-availability', 'get report availability')
			.withVerb(VerbType.GET)
			.withProtocol(protocolType)
			.withHost(host)
			.withPort(port)
			.withPathBuilder((pb) => {
				pb.withLiteralParameter('reports', 'reports')
					.withVariableParameter('source', 'source', 'source', false)
					.withLiteralParameter('availability', 'availability');
			})
			.withBasicAuthentication(credentials.username, credentials.password)
			.withRequestInterceptor(RequestInterceptor.PLAIN_TEXT_RESPONSE)
			.withResponseInterceptor(responseInterceptorForReportAvailabilityDeserialization)
			.withErrorInterceptor(ErrorInterceptor.GENERAL)
			.endpoint;

		this._getReportEndpoint = EndpointBuilder.for('get-report', 'get report')
			.withVerb(VerbType.GET)
			.withProtocol(protocolType)
			.withHost(host)
			.withPort(port)
			.withPathBuilder((pb) => {
				pb.withLiteralParameter('reports', 'reports')
					.withVariableParameter('source', 'source', 'source', false);
			})
			.withBasicAuthentication(credentials.username, credentials.password)
			.withRequestInterceptor(RequestInterceptor.PLAIN_TEXT_RESPONSE)
			.withResponseInterceptor(responseInterceptorForGetReport)
			.withErrorInterceptor(ErrorInterceptor.GENERAL)
			.endpoint;

		this._checkAuthenticationEndpoint = EndpointBuilder.for('check-authentication', 'get user authentication')
			.withVerb(VerbType.GET)
			.withProtocol(protocolType)
			.withHost(host)
			.withPort(port)
			.withPathBuilder((pb) => {
				pb.withLiteralParameter('service', 'service')
					.withLiteralParameter('authenticate', 'authenticate');
			})
			.withBasicAuthentication(credentials.username, credentials.password)
			.withRequestInterceptor(RequestInterceptor.PLAIN_TEXT_RESPONSE)
			.withResponseInterceptor(responseInterceptorForCheckAuthentication)
			.withErrorInterceptor(ErrorInterceptor.GENERAL)
			.endpoint;

		this._getVersionEndpoint = EndpointBuilder.for('get-service-version', 'get service version')
			.withVerb(VerbType.GET)
			.withProtocol(protocolType)
			.withHost(host)
			.withPort(port)
			.withPathBuilder((pb) => {
				pb.withLiteralParameter('service', 'service')
					.withLiteralParameter('version', 'version');
			})
			.withRequestInterceptor(RequestInterceptor.PLAIN_TEXT_RESPONSE)
			.withResponseInterceptor(responseInterceptorForGetVersion)
			.withErrorInterceptor(ErrorInterceptor.GENERAL)
			.endpoint;
	}

	/**
	 * Initializes the connection to the remote server and returns a promise
	 * containing the current instance.
	 *
	 * @public
	 * @async
	 * @returns {Promise<ReportGateway>}
	 */
	async start() {
		this._started = true;

		return this;
	}

	/**
	 * Starts a report.
	 *
	 * @public
	 * @async
	 * @param {Schema.ReportFilter} filter
	 * @param {Schema.ReportOutputConfig} output
	 * @returns {Promise<Schema.ReportStatus>}
	 */
	async startReport(filter, output) {
		checkStart.call(this);

		assert.argumentIsRequired(filter, 'filter', Object);
		assert.argumentIsOptional(output, 'output', Object);

		return await Gateway.invoke(this._startReportEndpoint, EventJobSchema.START.schema.format({ filter, output }));
	}

	/**
	 * Returns data regarding the status of a report (i.e. running, finished, etc).
	 *
	 * @public
	 * @async
	 * @param {String} source - The "source" identifier for the report.
	 * @return {Promise<Schema.ReportStatus>}
	 */
	async getReportAvailability(source) {
		checkStart.call(this);

		assert.argumentIsRequired(source, 'source', String);

		return await Gateway.invoke(this._getReportAvailabilityEndpoint, { source });
	}

	/**
	 * Assuming the report has completed, gets a link which can be used to
	 * download the actual report in CSV format.
	 *
	 * @public
	 * @async
	 * @param {String} source - The "source" identifier for the report.
	 * @return {Promise<ReportDownloadLink>}
	 */
	async getReport(source) {
		checkStart.call(this);

		assert.argumentIsRequired(source, 'source', String);

		return await Gateway.invoke(this._getReportEndpoint, { source });
	}

	/**
	 * Authenticates the current user and returns information regarding the current
	 * user and metadata regarding the remote service.
	 *
	 * @public
	 * @async
	 * @return {Promise<AuthenticationMetadata>}
	 */
	async checkAuthentication() {
		checkStart.call(this);

		return await Gateway.invoke(this._checkAuthenticationEndpoint, {});
	}

	/**
	 * Returns metadata regarding the remote service.
	 *
	 * @public
	 * @async
	 * @return {Promise<ServiceMetadata>}
	 */
	async getVersion() {
		checkStart.call(this);

		return await Gateway.invoke(this._getVersionEndpoint, {});
	}

	/**
	 * Creates and starts a new {@link ReportGateway} for an environment.
	 *
	 * @public
	 * @static
	 * @async
	 * @param {String} stage
	 * @param {Schema.ReportCredentials} credentials
	 * @returns {Promise<ReportGateway|null>}
	 */
	static async for(stage, credentials) {
		if (stage === 'staging') {
			return await ReportGateway.forStaging(credentials);
		} else if (stage === 'production') {
			return await ReportGateway.forProduction(credentials);
		} else {
			return null;
		}
	}

	/**
	 * Creates and starts a new {@link ReportGateway} for the staging environment.
	 *
	 * @public
	 * @static
	 * @async
	 * @param {Schema.ReportCredentials} credentials
	 * @returns {Promise<ReportGateway>}
	 */
	static async forStaging(credentials) {
		return await start(new ReportGateway('https', Configuration.stagingHost, 443, credentials));
	}

	/**
	 * Creates and starts a new {@link ReportGateway} for the production environment.
	 *
	 * @public
	 * @static
	 * @async
	 * @param {Schema.ReportCredentials} credentials
	 * @returns {Promise<ReportGateway>}
	 */
	static async forProduction(credentials) {
		return await start(new ReportGateway('https', Configuration.productionHost, 443, credentials));
	}

	toString() {
		return '[ReportGateway]';
	}
}

const responseInterceptorForReportStartDeserialization = ResponseInterceptor.fromDelegate((response) => {
	try {
		return JSON.parse(response.data, EventJobSchema.PROCESS.schema.getReviver());
	} catch (e) {
		console.log('Error deserializing report (using EventJobSchema.PROCESS schema)', e);
	}
});

const responseInterceptorForReportAvailabilityDeserialization = ResponseInterceptor.fromDelegate((response) => {
	try {
		return JSON.parse(response.data, EventJobSchema.PROCESS.schema.getReviver());
	} catch (e) {
		console.log('Error deserializing report availability (using EventJobSchema.PROCESS schema)', e);
	}
});

const responseInterceptorForGetReport = ResponseInterceptor.fromDelegate((response) => {
	try {
		return JSON.parse(response.data);
	} catch (e) {
		console.log('Error deserializing report', e);
	}
});

const responseInterceptorForCheckAuthentication = ResponseInterceptor.fromDelegate((response) => {
	try {
		return JSON.parse(response.data);
	} catch (e) {
		console.log('Error deserializing report authentication response', e);
	}
});

const responseInterceptorForGetVersion = ResponseInterceptor.fromDelegate((response) => {
	try {
		return JSON.parse(response.data);
	} catch (e) {
		console.log('Error deserializing report service version', e);
	}
});

async function start(gateway) {
	await gateway.start();

	return gateway;
}

function checkStart() {
	if (this.getIsDisposed()) {
		throw new Error('Unable to use gateway, the gateway has been disposed.');
	}

	if (!this._started) {
		throw new Error('Unable to use gateway, the gateway has not started.');
	}
}
