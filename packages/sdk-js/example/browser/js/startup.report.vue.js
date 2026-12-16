import ReportGateway from './../../../lib/gateway/ReportGateway.js';

import CustomerType from '@barchart/events-api-common/data/CustomerType.js';
import ProductType from '@barchart/events-api-common/data/ProductType.js';

import EventJobStatus from '@barchart/events-api-common/data/EventJobStatus.js';

import FailureType from '@barchart/common-js/api/failures/FailureType.js';

import Config from './example.config.js';

new Vue({
	el: '.wrapper',
	data: {
		selectedCustomer: '',
		selectedProduct: '',
		startTime: '',
		endTime: '',

		username: '',
		password: '',

		showAuth: true,
		stage: 'production',
		connecting: false,

		message: '',

		reports: [ ],

		reportGateway: null,

		config: Config,
	},
	methods: {
		connect() {
			if (this.connecting) {
				return;
			}

			if (!this.username || !this.password) {
				alert('Fill all required fields');

				return;
			}

			this.connecting = true;

			return connectReportGateway.call(this, ReportGateway.for(this.stage, { username: this.username, password: this.password }));
		},
		disconnect() {
			this.clear();

			this.username = '';
			this.password = '';

			this.reportGateway = null;

			this.showAuth = true;
		},
		start() {
			if (!validateFields.call(this)) {
				this.message = 'Fill required fields';

				return;
			}

			this.message = 'Sending...';

			const filter = {
				customer: CustomerType.parse(this.selectedCustomer),
				product: ProductType.parse(this.selectedProduct)
			};

			if (this.startTime) {
				filter.start = parseInt(this.startTime);
			}

			if (this.endTime) {
				filter.end = parseInt(this.endTime);
			}

			startReport.call(this, this.reportGateway.startReport(filter));
		},
		get(report) {
			if (report.status === EventJobStatus.RUNNING) {
				this.message = 'Sending...';

				return updateReportAvailability.call(this, report, this.reportGateway.getReportAvailability(report.source));
			} else if (report.status === EventJobStatus.COMPLETE) {
				return updateReportLink.call(this, report, this.reportGateway.getReport(report.source));
			}
		},
		clear() {
			clear.call(this);
		},
	}
});

async function connectReportGateway(request) {
	const gateway = await request;
	const authentication = gateway.checkAuthentication();
	let valid;

	try {
		valid = await authentication;
	} catch (errors) {
		valid = !errors.some(error => FailureType.fromCode(FailureType, error.value.code) === FailureType.REQUEST_AUTHORIZATION_FAILURE);
	}

	this.connecting = false;

	if (valid) {
		this.reportGateway = gateway;
		this.showAuth = false;
	} else {
		alert('Invalid credentials');
	}
}

async function startReport(request) {
	try {
		const response = await request;

		this.reports.push(format(response));
		this.message = response;
	} catch (err) {
		this.message = err;
	}
}

async function updateReportAvailability(report, request) {
	try {
		const response = await request;
		const index = this.reports.findIndex(r => r.source === report.source);

		if (index >= 0) {
			this.reports[index] = format(response);
		}

		this.message = response;

		if (response.status === EventJobStatus.COMPLETE) {
			this.get(this.reports[index]);
		}
	} catch (err) {
		this.message = err;
	}
}

async function updateReportLink(report, request) {
	const response = await request;
	const index = this.reports.findIndex(r => r.source === report.source);

	this.reports[index].link = response.link;
	this.message = `Report [ ${index + 1} ] is ready for download, click link (on left side of screen)`;
}

function format(response) {
	return {
		filter: response.filter,
		source: response.source,
		status: response.status,
	};
}

function clear() {
	this.reports = [ ];
	this.message = '';
}

function validateFields() {
	return !!this.selectedCustomer && !!this.selectedProduct;
}
