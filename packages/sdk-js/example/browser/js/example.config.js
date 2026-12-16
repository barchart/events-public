import Enum from '@barchart/common-js/lang/Enum.js';

import CustomerType from '@barchart/events-api-common/data/CustomerType.js';
import EventType from '@barchart/events-api-common/data/EventType.js';
import ProductType from '@barchart/events-api-common/data/ProductType.js';

import { version } from '../../../lib/index.js';

export default {
	version,
	stages: [
		'staging',
		'production',
	],
	customers: [
		CustomerType.BARCHART,
		CustomerType.TGAM
	],
	products: [
		ProductType.PORTFOLIO,
		ProductType.WATCHLIST,
		ProductType.ENTITLEMENTS,
		ProductType.ALERT,
		ProductType.MARKETPLACE,
		ProductType.CMDTYVIEW,
		ProductType.BARCHART_EXCEL,
		ProductType.BARCHART_WEB_EXCEL,
		ProductType.CMDTYVIEW_WEB_EXCEL
	],
	types: {
		[ProductType.PORTFOLIO.code]: Enum.getItems(EventType).filter(eventType => eventType.product === ProductType.PORTFOLIO),
		[ProductType.WATCHLIST.code]: Enum.getItems(EventType).filter(eventType => eventType.product === ProductType.WATCHLIST),
		[ProductType.ENTITLEMENTS.code]: Enum.getItems(EventType).filter(eventType => eventType.product === ProductType.ENTITLEMENTS),
		[ProductType.ALERT.code]: Enum.getItems(EventType).filter(eventType => eventType.product === ProductType.ALERT),
		[ProductType.MARKETPLACE.code]: Enum.getItems(EventType).filter(eventType => eventType.product === ProductType.MARKETPLACE),
		[ProductType.CMDTYVIEW.code]: Enum.getItems(EventType).filter(eventType => eventType.product === ProductType.CMDTYVIEW),
		[ProductType.BARCHART_EXCEL.code]: Enum.getItems(EventType).filter(eventType => eventType.product === ProductType.BARCHART_EXCEL),
		[ProductType.BARCHART_WEB_EXCEL.code]: Enum.getItems(EventType).filter(eventType => eventType.product === ProductType.BARCHART_WEB_EXCEL),
		[ProductType.CMDTYVIEW_WEB_EXCEL.code]: Enum.getItems(EventType).filter(eventType => eventType.product === ProductType.CMDTYVIEW_WEB_EXCEL),

	}
};
