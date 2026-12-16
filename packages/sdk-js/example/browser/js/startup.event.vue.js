import EventBatcher from './../../../lib/engine/EventBatcher.js';
import EventGateway from './../../../lib/gateway/EventGateway.js';

import CustomerType from '@barchart/events-api-common/data/CustomerType.js';
import ProductType from '@barchart/events-api-common/data/ProductType.js';
import EventType from '@barchart/events-api-common/data/EventType.js';

import Timestamp from '@barchart/common-js/lang/Timestamp.js';

import Config from './example.config.js';

new Vue({
	el: '.wrapper',
	data: {
		selectedCustomer: '',
		selectedProduct: '',
		selectedType: '',
		inputContext: '',

		message: '',

		events: [ ],

		auto: false,

		eventBatcher: null,
		eventGateway: null,

		showAuth: true,
		stage: 'production',

		config: Config,
	},
	methods: {
		async connect() {
			const gateway = await EventGateway.for(this.stage);

			this.eventGateway = gateway;
			this.eventBatcher = new EventBatcher(gateway, callback.bind(this));
			this.showAuth = false;
		},
		disconnect() {
			this.clear();

			this.eventGateway = null;
			this.eventBatcher = null;
			this.showAuth = true;
		},
		generate() {
			if (!validateFields.call(this)) {
				this.message = 'Fill all fields';

				return;
			}

			const event = {
				customer: CustomerType.parse(this.selectedCustomer),
				product: ProductType.parse(this.selectedProduct),
				type: EventType.parse(this.selectedType),
				timestamp: Timestamp.now(),
				context: this.inputContext.split(',').map((value) => value.trim()),
			};

			this.events.push(event);

			if (this.auto) {
				this.eventBatcher.push(event);
			}
		},
		send() {
			if (this.auto) {
				return;
			}

			if (!validateFields.call(this)) {
				this.message = 'Fill all fields';

				return;
			}

			if (this.events.length === 0) {
				this.message = 'Event stack is empty';

				return;
			}

			this.message = 'Sending...';

			sendEvents.call(this, this.eventGateway.createEvents(this.events));
		},
		clear() {
			clear.call(this);
		},
		switchMode() {
			if (this.auto) {
				this.events.forEach(event => this.eventBatcher.push(event));
				this.eventBatcher.start();

				this.message = 'Auto mode enabled';
			} else {
				this.eventBatcher.stop();
				this.eventBatcher.clear();

				this.message = 'Auto mode disabled';
			}
		}
	}
});

async function sendEvents(request) {
	try {
		const response = await request;

		callback.call(this, response);
	} catch (err) {
		callback.call(this, err);
	}
}

function callback(response) {
	clear.call(this);

	this.message = response;
}


function clear() {
	this.events = [ ];
	this.message = '';
}

function validateFields() {
	if (!this.selectedCustomer || !this.selectedProduct || !this.selectedType || !this.inputContext) {
		return false;
	}

	return true;
}
