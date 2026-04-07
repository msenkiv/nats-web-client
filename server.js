import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { connect, StringCodec } from 'nats';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json({ limit: '50mb' }));
app.use(express.static(path.join(currentDir, 'dist')));

const PORT = process.env.PORT || 3777;
const stringCodec = StringCodec();

let natsConnection = null;
let natsServerUrl = '';

const KNOWN_SUBJECTS = {
  'session-microservice': [
    { subject: 'session.api-gateway', constant: 'NATS_SESSION_API_GATEWAY' },
    { subject: 'authorization.api-gateway-swagger', constant: 'NATS_AUTHORIZATION_SWAGGER' },
    { subject: 'session.sap', constant: 'NATS_SESSION_SAP' },
    { subject: 'session.sap-addon-cte', constant: 'NATS_SESSION_SAP_ADDON_CTE' },
    { subject: 'session.kmm', constant: 'NATS_SESSION_KMM' },
    { subject: 'session.atm', constant: 'NATS_SESSION_ATM' },
    { subject: 'session.kmm-tos', constant: 'NATS_SESSION_KMM_TOS' },
    { subject: 'session.kmm-yms', constant: 'NATS_SESSION_KMM_YMS' },
    { subject: 'session.csc-pcs', constant: 'NATS_SESSION_CSC_PCS' },
    { subject: 'session.csc-invoice', constant: 'NATS_SESSION_CSC_INVOICE' },
    { subject: 'session.csc-cognos', constant: 'NATS_SESSION_CSC_COGNOS' },
    { subject: 'session-app.api-gateway', constant: 'NATS_SESSION_APP' },
    { subject: 'session.igates', constant: 'NATS_SESSION_IGATES' },
    { subject: 'create.integration-user', constant: 'NATS_CREATE_INTEGRATION_USER' },
    { subject: 'read.integration-user', constant: 'NATS_READ_INTEGRATION_USER' },
    { subject: 'update.integration-user', constant: 'NATS_UPDATE_INTEGRATION_USER' },
    { subject: 'delete.integration-user', constant: 'NATS_DELETE_INTEGRATION_USER' },
  ],
  'csc-microservice': [
    { subject: 'create.inbound-nfe-csc', constant: 'NATS_CREATE_INBOUND_NFE_CSC' },
    { subject: 'create.outbound-nfe-csc', constant: 'NATS_CREATE_OUTBOUND_NFE_CSC' },
    { subject: 'create.inbound-cte-csc', constant: 'NATS_CREATE_INBOUND_CTE_CSC' },
    { subject: 'create.outbound-cte-csc', constant: 'NATS_CREATE_OUTBOUND_CTE_CSC' },
  ],
  'sap-microservice': [
    { subject: 'create.tax-participant-sap', constant: 'NATS_CREATE_TAX_PARTICIPANT_SAP' },
    { subject: 'read.tax-participant-sap', constant: 'NATS_READ_TAX_PARTICIPANT_SAP' },
    { subject: 'update.tax-participant-sap', constant: 'NATS_UPDATE_TAX_PARTICIPANT_SAP' },
    { subject: 'delete.tax-participant-sap', constant: 'NATS_DELETE_TAX_PARTICIPANT_SAP' },
    { subject: 'create.supplier-sap', constant: 'NATS_CREATE_SUPPLIER_SAP' },
    { subject: 'read.supplier-sap', constant: 'NATS_READ_SUPPLIER_SAP' },
    { subject: 'update.supplier-sap', constant: 'NATS_UPDATE_SUPPLIER_SAP' },
    { subject: 'delete.supplier-sap', constant: 'NATS_DELETE_SUPPLIER_SAP' },
    { subject: 'create.product-item-sap', constant: 'NATS_CREATE_PRODUCT_ITEM_SAP' },
    { subject: 'read.product-item-sap', constant: 'NATS_READ_PRODUCT_ITEM_SAP' },
    { subject: 'update.product-item-sap', constant: 'NATS_UPDATE_PRODUCT_ITEM_SAP' },
    { subject: 'delete.product-item-sap', constant: 'NATS_DELETE_PRODUCT_ITEM_SAP' },
    { subject: 'cancel.product-item-sap', constant: 'NATS_CANCEL_PRODUCT_ITEM_SAP' },
    { subject: 'read.sap.length-measures', constant: 'NATS_READ_SAP_LENGTH_MEASURES' },
    { subject: 'create.measurement-unit-sap', constant: 'NATS_CREATE_MEASUREMENT_UNIT_SAP' },
    { subject: 'read.measurement-unit-sap', constant: 'NATS_READ_MEASUREMENT_UNIT_SAP' },
    { subject: 'update.measurement-unit-sap', constant: 'NATS_UPDATE_MEASUREMENT_UNIT_SAP' },
    { subject: 'create.journal-entries-sap', constant: 'NATS_CREATE_JOURNAL_ENTRIES_SAP' },
    { subject: 'read.journal-entries-sap', constant: 'NATS_READ_JOURNAL_ENTRIES_SAP' },
    { subject: 'cancel.journal-entries-sap', constant: 'NATS_CANCEL_JOURNAL_ENTRIES_SAP' },
    { subject: 'read.sap.item-groups', constant: 'NATS_READ_SAP_ITEM_GROUPS' },
    { subject: 'create.items-sap', constant: 'NATS_CREATE_ITEMS_SAP' },
    { subject: 'update.items-sap', constant: 'NATS_UPDATE_ITEMS_SAP' },
    { subject: 'cancel.items-sap', constant: 'NATS_CANCEL_ITEMS_SAP' },
    { subject: 'create.devolution-invoice-sap', constant: 'NATS_CREATE_DEVOLUTION_INVOICE_SAP' },
    { subject: 'read.devolution-invoice-sap', constant: 'NATS_READ_DEVOLUTION_INVOICE_SAP' },
    { subject: 'cancel.devolution-invoice-sap', constant: 'NATS_CANCEL_DEVOLUTION_INVOICE_SAP' },
    { subject: 'create.inbound-invoice-sap', constant: 'NATS_CREATE_INBOUND_INVOICE_SAP' },
    { subject: 'read.inbound-invoice-sap', constant: 'NATS_READ_INBOUND_INVOICE_SAP' },
    { subject: 'read.active-inbound-invoice-sap', constant: 'NATS_READ_ACTIVE_INBOUND_INVOICE_SAP' },
    { subject: 'cancel.inbound-invoice-sap', constant: 'NATS_CANCEL_INBOUND_INVOICE_SAP' },
    { subject: 'update.reopen-inbound-invoice-sap', constant: 'NATS_UPDATE_REOPEN_INBOUND_INVOICE_SAP' },
    { subject: 'create.outbound-invoice-sap', constant: 'NATS_CREATE_OUTBOUND_INVOICE_SAP' },
    { subject: 'read.outbound-invoice-sap', constant: 'NATS_READ_OUTBOUND_INVOICE_SAP' },
    { subject: 'cancel.outbound-invoice-sap', constant: 'NATS_CANCEL_OUTBOUND_INVOICE_SAP' },
    { subject: 'read.sap.fed-servc', constant: 'NATS_READ_SAP_FED_SERVC' },
    { subject: 'read.drafts-sap', constant: 'NATS_READ_DRAFTS_SAP' },
    { subject: 'update.draft-sap', constant: 'NATS_UPDATE_DRAFT_SAP' },
    { subject: 'update.draft-to-document-sap', constant: 'NATS_UPDATE_DRAFT_TO_DOCUMENT_SAP' },
    { subject: 'read.documents-pac-csc-sap', constant: 'NATS_READ_DOCUMENTS_PAC_CSC_SAP' },
    { subject: 'update.documents-pac-csc-sap', constant: 'NATS_UPDATE_DOCUMENTS_PAC_CSC_SAP' },
    { subject: 'create.pre-lcm-spr-csc-sap', constant: 'NATS_CREATE_PRE_LCM_SPR_CSC_SAP' },
    { subject: 'read.accounting-balance-spr-csc-sap', constant: 'NATS_READ_ACCOUNTING_BALANCE_SPR_CSC_SAP' },
    { subject: 'create.cte-addon-sap', constant: 'NATS_CREATE_CTE_ADDON_SAP' },
    { subject: 'read.xml-cte-addon-sap', constant: 'NATS_READ_XML_CTE_ADDON_SAP' },
    { subject: 'cancel.cte-addon-sap', constant: 'NATS_CANCEL_CTE_ADDON_SAP' },
    { subject: 'create.cte-complement-addon-sap', constant: 'NATS_CREATE_CTE_COMPLEMENT_ADDON_SAP' },
    { subject: 'revert.cte-addon-sap', constant: 'NATS_REVERT_CTE_ADDON_SAP' },
    { subject: 'create.lcm-portal-fi-sap', constant: 'NATS_CREATE_LCM_PORTAL_FI_SAP' },
    { subject: 'read.suppliers-portal-fi-sap', constant: 'NATS_READ_SUPPLIERS_PORTAL_FI_SAP' },
    { subject: 'read.exchange-rates-portal-fi-sap', constant: 'NATS_READ_EXCHANGE_RATES_PORTAL_FI_SAP' },
    { subject: 'create.advance-payment-portal-fi-sap', constant: 'NATS_CREATE_ADVANCE_PAYMENT_PORTAL_FI_SAP' },
    { subject: 'create.reversal-portal-fi-sap', constant: 'NATS_CREATE_REVERSAL_PORTAL_FI_SAP' },
    { subject: 'create.lcm-portal-ndrc-sap', constant: 'NATS_CREATE_LCM_PORTAL_NDRC_SAP' },
    { subject: 'create.reversal-lcm-portal-ndrc-sap', constant: 'NATS_CREATE_REVERSAL_LCM_PORTAL_NDRC_SAP' },
    { subject: 'read.companies-portal-ndrc-sap', constant: 'NATS_READ_COMPANIES_PORTAL_NDRC_SAP' },
    { subject: 'read.centers-portal-ndrc-sap', constant: 'NATS_READ_CENTERS_PORTAL_NDRC_SAP' },
    { subject: 'read.cost-center-portal-ndrc-sap', constant: 'NATS_READ_COST_CENTER_PORTAL_NDRC_SAP' },
    { subject: 'read.accounts-portal-ndrc-sap', constant: 'NATS_READ_ACCOUNTS_PORTAL_NDRC_SAP' },
    { subject: 'read.pep-elements-portal-ndrc-sap', constant: 'NATS_READ_PEP_ELEMENTS_PORTAL_NDRC_SAP' },
    { subject: 'select.chart-account-sap', constant: 'NATS_FIND_CHART_ACCOUNTS_SAP' },
    { subject: 'read.business-places-sap', constant: 'NATS_READ_BUSINESS_PLACES_SAP' },
    { subject: 'read.sap.asset-classes', constant: 'NATS_READ_SAP_ASSET_CLASSES' },
    { subject: 'create.journal-entries-csc-sap', constant: 'NATS_CREATE_CSC_SAP_JOURNAL_ENTRIES' },
    { subject: 'read.pre-accounting-entries-sap', constant: 'NATS_READ_SAP_PRE_ACCOUNTING_ENTRIES' },
  ],
  'sglog-microservice': [
    { subject: 'create.dacte-archive-sglog', constant: 'NATS_CREATE_DACTE_ARCHIVE_SGLOG' },
    { subject: 'update.dacte-archive-sglog', constant: 'NATS_UPDATE_DACTE_ARCHIVE_SGLOG' },
    { subject: 'read.dacte-sglog', constant: 'NATS_READ_DACTE_SGLOG' },
    { subject: 'read.user-sglog', constant: 'NATS_READ_USER_SGLOG' },
    { subject: 'create.supplier-sglog', constant: 'NATS_CREATE_SUPPLIER_SGLOG' },
    { subject: 'update.supplier-sglog', constant: 'NATS_UPDATE_SUPPLIER_SGLOG' },
    { subject: 'read.contingency-sglog', constant: 'NATS_READ_CONTINGENCY_SGLOG' },
    { subject: 'update.disapproved-contingency-sglog', constant: 'NATS_DISAPPROVED_CONTINGENCY_SGLOG' },
    { subject: 'update.approved-contingency-sglog', constant: 'NATS_APPROVED_CONTINGENCY_SGLOG' },
    { subject: 'create.customer-sglog', constant: 'NATS_CREATE_CUSTOMER_SGLOG' },
    { subject: 'update.customer-sglog', constant: 'NATS_UPDATE_CUSTOMER_SGLOG' },
    { subject: 'read.company-sglog', constant: 'NATS_READ_COMPANY_SGLOG' },
  ],
  'agendamento-microservice': [
    { subject: 'read.validate-collection', constant: 'NATS_READ_VALIDATE_COLLECTION' },
    { subject: 'update.road-scheduling', constant: 'NATS_UPDATE_ROAD_SCHEDULING' },
    { subject: 'create.road-scheduling-event', constant: 'NATS_CREATE_ROAD_SCHEDULING_EVENT' },
    { subject: 'create.road-scheduling-weighing', constant: 'NATS_CREATE_ROAD_SCHEDULING_WEIGHING' },
    { subject: 'update.road-scheduling-occurrence', constant: 'NATS_UPDATE_ROAD_SCHEDULING_OCCURRENCE' },
  ],
  'senior-microservice': [
    { subject: 'read.employees-senior', constant: 'NATS_READ_EMPLOYEES_SENIOR' },
    { subject: 'read.poc.company', constant: 'NATS_READ_POC_COMPANY' },
    { subject: 'create.poc.company', constant: 'NATS_CREATE_POC_COMPANY' },
    { subject: 'update.poc.company', constant: 'NATS_UPDATE_POC_COMPANY' },
    { subject: 'read.poc.branch', constant: 'NATS_READ_POC_BRANCH' },
    { subject: 'create.poc.branch', constant: 'NATS_CREATE_POC_BRANCH' },
    { subject: 'update.poc.branch', constant: 'NATS_UPDATE_POC_BRANCH' },
    { subject: 'read.poc.cost-center', constant: 'NATS_READ_POC_COST_CENTER' },
    { subject: 'create.poc.cost-center', constant: 'NATS_CREATE_POC_COST_CENTER' },
    { subject: 'update.poc.cost-center', constant: 'NATS_UPDATE_POC_COST_CENTER' },
    { subject: 'read.poc.division', constant: 'NATS_READ_POC_DIVISION' },
    { subject: 'create.poc.division', constant: 'NATS_CREATE_POC_DIVISION' },
    { subject: 'update.poc.division', constant: 'NATS_UPDATE_POC_DIVISION' },
    { subject: 'read.poc.job-position', constant: 'NATS_READ_POC_JOB_POSITION' },
    { subject: 'create.poc.job-position', constant: 'NATS_CREATE_POC_JOB_POSITION' },
    { subject: 'update.poc.job-position', constant: 'NATS_UPDATE_POC_JOB_POSITION' },
    { subject: 'read.poc.position', constant: 'NATS_READ_POC_POSITION' },
    { subject: 'create.poc.position', constant: 'NATS_CREATE_POC_POSITION' },
    { subject: 'update.poc.position', constant: 'NATS_UPDATE_POC_POSITION' },
    { subject: 'create.poc.employee', constant: 'NATS_CREATE_POC_EMPLOYEE' },
    { subject: 'read.poc.employee', constant: 'NATS_READ_POC_EMPLOYEE' },
    { subject: 'update.poc.employee', constant: 'NATS_UPDATE_POC_EMPLOYEE' },
  ],
  'multisoftware-microservice': [
    { subject: 'create.vehicle-multisoftware', constant: 'NATS_CREATE_VEHICLE_MULTISOFTWARE' },
    { subject: 'integrate.previous-invoice-multisoftware', constant: 'NATS_INTEGRATE_PREVIOUS_INVOICE_MULTISOFTWARE' },
    { subject: 'read.invoices-list-by-period-multisoftware', constant: 'NATS_READ_PREVIOUS_INVOICE_BY_PERIOD_MULTISOFTWARE' },
    { subject: 'read.invoices-list-by-load-multisoftware', constant: 'NATS_READ_PREVIOUS_INVOICE_BY_LOAD_MULTISOFTWARE' },
    { subject: 'create.load-multisoftware', constant: 'NATS_CREATE_LOAD_MULTISOFTWARE' },
    { subject: 'close.load-multisoftware', constant: 'NATS_CLOSE_LOAD_MULTISOFTWARE' },
    { subject: 'delete.load-multisoftware', constant: 'NATS_DELETE_LOAD_MULTISOFTWARE' },
    { subject: 'update.load-multisoftware', constant: 'NATS_UPDATE_LOAD_MULTISOFTWARE' },
    { subject: 'get.load-cancellation-status-multisoftware', constant: 'NATS_GET_LOAD_CANCELLATION_STATUS_MULTISOFTWARE' },
    { subject: 'get.invoices-list-by-period-multisoftware', constant: 'NATS_GET_INVOICES_LIST_BY_PERIOD_MULTISOFTWARE' },
    { subject: 'get.invoices-subscriber', constant: 'NATS_SAVE_INVOICE_TO_DB' },
  ],
};

app.post('/api/connect', async (req, res) => {
  const { url } = req.body;
  try {
    if (natsConnection) {
      await natsConnection.close();
      natsConnection = null;
    }
    natsConnection = await connect({ servers: url, timeout: 5000 });
    natsServerUrl = url;
    natsConnection.closed().then(() => {
      natsConnection = null;
      natsServerUrl = '';
    });
    res.json({ ok: true, server: url });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post('/api/disconnect', async (req, res) => {
  try {
    if (natsConnection) {
      await natsConnection.drain();
      natsConnection = null;
      natsServerUrl = '';
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.get('/api/status', (req, res) => {
  res.json({ connected: !!natsConnection, server: natsServerUrl });
});

app.get('/api/subjects', (req, res) => {
  res.json(KNOWN_SUBJECTS);
});

app.post('/api/request', async (req, res) => {
  if (!natsConnection) {
    return res.status(400).json({ ok: false, error: 'Not connected to NATS' });
  }

  const { subject, payload, timeout = 30000, nestjsFormat = true } = req.body;

  try {
    const messageData = nestjsFormat
      ? { pattern: subject, data: payload, id: crypto.randomUUID() }
      : payload;

    const encoded = stringCodec.encode(JSON.stringify(messageData));
    const startTime = Date.now();
    const msg = await natsConnection.request(subject, encoded, { timeout });
    const elapsed = Date.now() - startTime;

    let response;
    try {
      response = JSON.parse(stringCodec.decode(msg.data));
    } catch {
      response = stringCodec.decode(msg.data);
    }

    let finalResponse = response;
    if (response && typeof response === 'object' && 'response' in response) {
      finalResponse = response.response;
      if (response.err) {
        return res.json({ ok: false, elapsed, error: response.err, raw: response });
      }
    }

    res.json({ ok: true, elapsed, data: finalResponse, raw: response });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post('/api/publish', async (req, res) => {
  if (!natsConnection) {
    return res.status(400).json({ ok: false, error: 'Not connected to NATS' });
  }

  const { subject, payload, nestjsFormat = true } = req.body;

  try {
    const messageData = nestjsFormat
      ? { pattern: subject, data: payload, id: crypto.randomUUID() }
      : payload;

    natsConnection.publish(subject, stringCodec.encode(JSON.stringify(messageData)));
    await natsConnection.flush();
    res.json({ ok: true, message: 'Published successfully' });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.get('*', (req, res) => {
  res.sendFile(path.join(currentDir, 'dist', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`NATS Web Client running at http://localhost:${PORT}`);
});
