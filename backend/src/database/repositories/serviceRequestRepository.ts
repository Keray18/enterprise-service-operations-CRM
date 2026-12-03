import crypto from 'crypto';
import oracledb from 'oracledb';
import {
  CallType,
  ServiceRequestStatus,
  ServiceRequestWithRelationsRecord,
  ServiceType,
  WarrantyStatus,
} from '../../types/callCenter.js';
import { PaginatedResult } from '../../types/catalog.js';
import {
  EngineerJobsParams,
  EngineerKpisRecord,
  ReassignEngineerJobsResult,
} from '../../types/engineer.js';
import { normalizeIndianMobile } from '../../utils/phoneUtils.js';
import { getOracleConnection } from '../oraclePool.js';

function mapRowToServiceRequest(row: any): ServiceRequestWithRelationsRecord {
  return {
    requestId: row.REQUEST_ID,
    jobNumber: row.JOB_NUMBER,
    customerId: row.CUSTOMER_ID,
    brandId: row.BRAND_ID,
    productId: row.PRODUCT_ID,
    modelId: row.MODEL_ID,
    serialNumber: row.SERIAL_NUMBER || undefined,
    purchaseDate: row.PURCHASE_DATE ? new Date(row.PURCHASE_DATE) : undefined,
    invoiceNo: row.INVOICE_NO || undefined,
    dealerName: row.DEALER_NAME || undefined,
    callType: row.CALL_TYPE as CallType,
    serviceType: row.SERVICE_TYPE as ServiceType,
    status: row.STATUS as ServiceRequestStatus,
    warrantyStatus: row.WARRANTY_STATUS as WarrantyStatus,
    assignedLocationId: row.ASSIGNED_LOCATION_ID || undefined,
    assignedEngineerId: row.ASSIGNED_ENGINEER_ID || undefined,
    vocId: row.VOC_ID || undefined,
    vocDescription: row.VOC_DESCRIPTION || undefined,
    problemDescription: row.PROBLEM_DESCRIPTION || undefined,
    customerAddress: row.CUSTOMER_ADDRESS || undefined,
    customerPincode: row.CUSTOMER_PINCODE || undefined,
    customerStateId: row.CUSTOMER_STATE_ID || undefined,
    customerCityId: row.CUSTOMER_CITY_ID || undefined,
    customerPhone: row.CUSTOMER_PHONE || undefined,
    registeredBy: row.REGISTERED_BY || undefined,
    registeredByUsername: row.REGISTERED_BY_USERNAME || undefined,
    registeredAt: new Date(row.REGISTERED_AT),
    sla48hExpiresAt: row.SLA_48H_EXPIRES_AT ? new Date(row.SLA_48H_EXPIRES_AT) : undefined,
    acknowledgedAt: row.ACKNOWLEDGED_AT ? new Date(row.ACKNOWLEDGED_AT) : undefined,
    acknowledgedBy: row.ACKNOWLEDGED_BY || undefined,
    acknowledgedByUsername: row.ACKNOWLEDGED_BY_USERNAME || undefined,
    reassignmentRequested: row.REASSIGNMENT_REQUESTED || 'N',
    reassignmentReason: row.REASSIGNMENT_REASON || undefined,
    reassignmentRemarks: row.REASSIGNMENT_REMARKS || undefined,
    reassignmentRequestedBy: row.REASSIGNMENT_REQUESTED_BY || undefined,
    reassignmentRequestedAt: row.REASSIGNMENT_REQUESTED_AT ? new Date(row.REASSIGNMENT_REQUESTED_AT) : undefined,
    assignmentSource: row.ASSIGNMENT_SOURCE || 'AUTOMATIC_DEFAULT_ASF',
    assignmentFailedReason: row.ASSIGNMENT_FAILED_REASON || undefined,
    appointmentDate: row.APPOINTMENT_DATE ? new Date(row.APPOINTMENT_DATE) : undefined,
    appointmentSlot: row.APPOINTMENT_SLOT || undefined,
    travelDistanceKm: row.TRAVEL_DISTANCE_KM != null ? Number(row.TRAVEL_DISTANCE_KM) : undefined,
    areaType: row.AREA_TYPE || undefined,
    checkedInAt: row.CHECKED_IN_AT ? new Date(row.CHECKED_IN_AT) : undefined,
    slaBreached48h: row.SLA_BREACHED_48H || 'N',
    slaBreached48hAt: row.SLA_BREACHED_48H_AT ? new Date(row.SLA_BREACHED_48H_AT) : undefined,
    slaBreached168h: row.SLA_BREACHED_168H || 'N',
    slaBreached168hAt: row.SLA_BREACHED_168H_AT ? new Date(row.SLA_BREACHED_168H_AT) : undefined,
    // Phase 2B diagnosis and repair fields
    faultId: row.FAULT_ID || undefined,
    defectId: row.DEFECT_ID || undefined,
    repairCodeId: row.REPAIR_CODE_ID || undefined,
    voeDescription: row.VOE_DESCRIPTION || undefined,
    observations: row.OBSERVATIONS || undefined,
    repairAction: row.REPAIR_ACTION || undefined,
    repairRemarks: row.REPAIR_REMARKS || undefined,
    repairAt: row.REPAIR_AT || 'ON_SITE',
    diagnosedAt: row.DIAGNOSED_AT ? new Date(row.DIAGNOSED_AT) : undefined,
    diagnosedBy: row.DIAGNOSED_BY || undefined,
    repairedAt: row.REPAIRED_AT ? new Date(row.REPAIRED_AT) : undefined,
    repairedBy: row.REPAIRED_BY || undefined,
    replacementReason: row.REPLACEMENT_REASON || undefined,
    replacementRemarks: row.REPLACEMENT_REMARKS || undefined,
    cancellationReason: row.CANCELLATION_REASON || undefined,
    cancellationRemarks: row.CANCELLATION_REMARKS || undefined,
    specialPartEstimateRemarks: row.SPECIAL_PART_ESTIMATE_REMARKS || undefined,
    specialPartEstimateAmount: row.SPECIAL_PART_ESTIMATE_AMOUNT != null ? Number(row.SPECIAL_PART_ESTIMATE_AMOUNT) : undefined,
    specialPartApprovedAt: row.SPECIAL_PART_APPROVED_AT ? new Date(row.SPECIAL_PART_APPROVED_AT) : undefined,
    specialPartApprovedBy: row.SPECIAL_PART_APPROVED_BY || undefined,
    laborCharge: Number(row.LABOR_CHARGE || 0),
    partsTotalCharge: Number(row.PARTS_TOTAL_CHARGE || 0),
    totalEstimateAmount: Number(row.TOTAL_ESTIMATE_AMOUNT || 0),
    // Phase 2C additions
    replacementApprovalNo: row.REPLACEMENT_APPROVAL_NO || undefined,
    closedAt: row.CLOSED_AT ? new Date(row.CLOSED_AT) : undefined,
    closedBy: row.CLOSED_BY || undefined,
    cancelledAt: row.CANCELLED_AT ? new Date(row.CANCELLED_AT) : undefined,
    cancelledBy: row.CANCELLED_BY || undefined,
    supervisorOverrideReason: row.SUPERVISOR_OVERRIDE_REASON || undefined,
    escalationReason: row.ESCALATION_REASON || undefined,
    escalatedAt: row.ESCALATED_AT ? new Date(row.ESCALATED_AT) : undefined,
    escalatedBy: row.ESCALATED_BY || undefined,
    idempotencyKey: row.IDEMPOTENCY_KEY || undefined,
    versionNo: Number(row.VERSION_NO || 1),
    createdAt: new Date(row.CREATED_AT),
    updatedAt: new Date(row.UPDATED_AT),
    customerName: row.CUSTOMER_NAME || 'Unknown Customer',
    customerCode: row.CUSTOMER_CODE || 'N/A',
    brandName: row.BRAND_NAME || 'Unknown Brand',
    brandCode: row.BRAND_CODE || 'N/A',
    productName: row.PRODUCT_NAME || 'Unknown Product',
    productCode: row.PRODUCT_CODE || 'N/A',
    modelName: row.MODEL_NAME || 'Unknown Model',
    modelCode: row.MODEL_CODE || 'N/A',
    assignedLocationName: row.ASSIGNED_LOCATION_NAME || undefined,
    assignedEngineerName: row.ASSIGNED_ENGINEER_NAME || undefined,
    assignedEngineerPhone: row.ASSIGNED_ENGINEER_PHONE || undefined,
    stateName: row.STATE_NAME || undefined,
    cityName: row.CITY_NAME || undefined,
    // Phase 2B relations
    faultCode: row.FAULT_CODE || undefined,
    faultDescription: row.FAULT_DESCRIPTION || undefined,
    defectCode: row.DEFECT_CODE || undefined,
    defectDescription: row.DEFECT_DESCRIPTION || undefined,
    repairCode: row.REPAIR_CODE || undefined,
    repairActionDescription: row.REPAIR_ACTION_DESC || undefined,
    diagnosedByName: row.DIAGNOSED_BY_NAME || undefined,
    repairedByName: row.REPAIRED_BY_NAME || undefined,
  };
}

const BASE_SELECT_SQL = `
  SELECT 
    sr.REQUEST_ID,
    sr.JOB_NUMBER,
    sr.CUSTOMER_ID,
    sr.BRAND_ID,
    sr.PRODUCT_ID,
    sr.MODEL_ID,
    sr.SERIAL_NUMBER,
    sr.PURCHASE_DATE,
    sr.INVOICE_NO,
    sr.DEALER_NAME,
    sr.CALL_TYPE,
    sr.SERVICE_TYPE,
    sr.STATUS,
    sr.WARRANTY_STATUS,
    sr.ASSIGNED_LOCATION_ID,
    sr.ASSIGNED_ENGINEER_ID,
    sr.VOC_ID,
    sr.VOC_DESCRIPTION,
    sr.PROBLEM_DESCRIPTION,
    sr.CUSTOMER_ADDRESS,
    sr.CUSTOMER_PINCODE,
    sr.CUSTOMER_STATE_ID,
    sr.CUSTOMER_CITY_ID,
    sr.CUSTOMER_PHONE,
    sr.REGISTERED_BY,
    sr.REGISTERED_BY_USERNAME,
    sr.REGISTERED_AT,
    sr.SLA_48H_EXPIRES_AT,
    sr.ACKNOWLEDGED_AT,
    sr.ACKNOWLEDGED_BY,
    sr.ACKNOWLEDGED_BY_USERNAME,
    sr.REASSIGNMENT_REQUESTED,
    sr.REASSIGNMENT_REASON,
    sr.REASSIGNMENT_REMARKS,
    sr.REASSIGNMENT_REQUESTED_BY,
    sr.REASSIGNMENT_REQUESTED_AT,
    sr.ASSIGNMENT_SOURCE,
    sr.ASSIGNMENT_FAILED_REASON,
    sr.APPOINTMENT_DATE,
    sr.APPOINTMENT_SLOT,
    sr.TRAVEL_DISTANCE_KM,
    sr.AREA_TYPE,
    sr.CHECKED_IN_AT,
    sr.SLA_BREACHED_48H,
    sr.SLA_BREACHED_48H_AT,
    sr.SLA_BREACHED_168H,
    sr.SLA_BREACHED_168H_AT,
    sr.FAULT_ID,
    sr.DEFECT_ID,
    sr.REPAIR_CODE_ID,
    sr.VOE_DESCRIPTION,
    sr.OBSERVATIONS,
    sr.REPAIR_ACTION,
    sr.REPAIR_REMARKS,
    sr.REPAIR_AT,
    sr.DIAGNOSED_AT,
    sr.DIAGNOSED_BY,
    sr.REPAIRED_AT,
    sr.REPAIRED_BY,
    sr.REPLACEMENT_REASON,
    sr.REPLACEMENT_REMARKS,
    sr.CANCELLATION_REASON,
    sr.CANCELLATION_REMARKS,
    sr.SPECIAL_PART_ESTIMATE_REMARKS,
    sr.SPECIAL_PART_ESTIMATE_AMOUNT,
    sr.SPECIAL_PART_APPROVED_AT,
    sr.SPECIAL_PART_APPROVED_BY,
    sr.LABOR_CHARGE,
    sr.PARTS_TOTAL_CHARGE,
    sr.TOTAL_ESTIMATE_AMOUNT,
    sr.REPLACEMENT_APPROVAL_NO,
    sr.CLOSED_AT,
    sr.CLOSED_BY,
    sr.CANCELLED_AT,
    sr.CANCELLED_BY,
    sr.SUPERVISOR_OVERRIDE_REASON,
    sr.ESCALATION_REASON,
    sr.ESCALATED_AT,
    sr.ESCALATED_BY,
    sr.IDEMPOTENCY_KEY,
    sr.VERSION_NO,
    sr.CREATED_AT,
    sr.UPDATED_AT,
    c.FULL_NAME AS CUSTOMER_NAME,
    c.CUSTOMER_CODE AS CUSTOMER_CODE,
    b.BRAND_NAME,
    b.BRAND_CODE,
    p.PRODUCT_NAME,
    p.PRODUCT_CODE,
    m.MODEL_NAME,
    m.MODEL_CODE,
    loc.LOCATION_NAME AS ASSIGNED_LOCATION_NAME,
    u_eng.FULL_NAME AS ASSIGNED_ENGINEER_NAME,
    u_eng.PHONE_NUMBER AS ASSIGNED_ENGINEER_PHONE,
    s.STATE_NAME,
    ci.CITY_NAME,
    fm.FAULT_CODE,
    fm.FAULT_DESCRIPTION,
    dm.DEFECT_CODE,
    dm.DEFECT_DESCRIPTION,
    rcm.REPAIR_CODE,
    rcm.REPAIR_ACTION AS REPAIR_ACTION_DESC,
    u_diag.FULL_NAME AS DIAGNOSED_BY_NAME,
    u_rep.FULL_NAME AS REPAIRED_BY_NAME
  FROM SERVICE_REQUESTS sr
  JOIN CUSTOMERS c ON sr.CUSTOMER_ID = c.CUSTOMER_ID
  JOIN BRANDS b ON sr.BRAND_ID = b.BRAND_ID
  JOIN PRODUCTS p ON sr.PRODUCT_ID = p.PRODUCT_ID
  JOIN MODELS m ON sr.MODEL_ID = m.MODEL_ID
  LEFT JOIN LOCATIONS loc ON sr.ASSIGNED_LOCATION_ID = loc.LOCATION_ID
  LEFT JOIN APP_USERS u_eng ON sr.ASSIGNED_ENGINEER_ID = u_eng.USER_ID
  LEFT JOIN STATES s ON sr.CUSTOMER_STATE_ID = s.STATE_ID
  LEFT JOIN CITIES ci ON sr.CUSTOMER_CITY_ID = ci.CITY_ID
  LEFT JOIN FAULT_MASTERS fm ON sr.FAULT_ID = fm.FAULT_ID
  LEFT JOIN DEFECT_MASTERS dm ON sr.DEFECT_ID = dm.DEFECT_ID
  LEFT JOIN REPAIR_CODE_MASTERS rcm ON sr.REPAIR_CODE_ID = rcm.REPAIR_CODE_ID
  LEFT JOIN APP_USERS u_diag ON sr.DIAGNOSED_BY = u_diag.USER_ID
  LEFT JOIN APP_USERS u_rep ON sr.REPAIRED_BY = u_rep.USER_ID
`;

export class ServiceRequestRepository {
  /**
   * Generates a unique, concurrency-safe human-readable Job Number using an Oracle sequence.
   * Format: TT + BrandCode(2) + ProductCode(2) + YYMMDD + Seq(4) (e.g. TTSKAC2610201001)
   */
  async generateJobNumber(brandCode: string, productCode: string, conn: oracledb.Connection): Promise<string> {
    const brandPrefix = (brandCode.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 2) || 'XX').padEnd(2, 'X');
    const productPrefix = (productCode.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 2) || 'YY').padEnd(2, 'Y');

    const sql = `
      SELECT 'TT' || :brandPrefix || :productPrefix || TO_CHAR(SYSTIMESTAMP AT TIME ZONE 'Asia/Kolkata', 'YYMMDD') || LPAD(JOB_NUMBER_SEQ.NEXTVAL, 4, '0') AS JOB_NO 
      FROM DUAL
    `;

    const res = await conn.execute<{ JOB_NO: string }>(
      sql,
      { brandPrefix, productPrefix },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    const jobNo = res.rows?.[0]?.JOB_NO;
    if (!jobNo) {
      throw new Error('Failed to generate Job Number from JOB_NUMBER_SEQ');
    }
    return jobNo;
  }

  /**
   * Creates a service request in an active transaction.
   */
  async createServiceRequest(
    data: {
      jobNumber: string;
      customerId: string;
      brandId: string;
      productId: string;
      modelId: string;
      serialNumber?: string;
      purchaseDate?: Date;
      invoiceNo?: string;
      dealerName?: string;
      callType: CallType;
      serviceType: ServiceType;
      status: ServiceRequestStatus;
      warrantyStatus: WarrantyStatus;
      assignedLocationId?: string;
      assignmentSource?: 'AUTOMATIC_DEFAULT_ASF' | 'MANUAL_ROUTING' | 'REASSIGNMENT' | 'GEOGRAPHIC_PINCODE' | 'UNASSIGNED_PENDING';
      assignmentFailedReason?: string;
      vocId?: string;
      vocDescription?: string;
      problemDescription?: string;
      customerAddress?: string;
      customerPincode?: string;
      customerStateId?: string;
      customerCityId?: string;
      customerPhone?: string;
      registeredBy?: string;
      registeredByUsername?: string;
      sla48hExpiresAt?: Date;
      idempotencyKey?: string;
    },
    conn: oracledb.Connection
  ): Promise<ServiceRequestWithRelationsRecord> {
    const requestId = crypto.randomUUID();

    const insertSql = `
      INSERT INTO SERVICE_REQUESTS (
        REQUEST_ID,
        JOB_NUMBER,
        CUSTOMER_ID,
        BRAND_ID,
        PRODUCT_ID,
        MODEL_ID,
        SERIAL_NUMBER,
        PURCHASE_DATE,
        INVOICE_NO,
        DEALER_NAME,
        CALL_TYPE,
        SERVICE_TYPE,
        STATUS,
        WARRANTY_STATUS,
        ASSIGNED_LOCATION_ID,
        ASSIGNMENT_SOURCE,
        ASSIGNMENT_FAILED_REASON,
        VOC_ID,
        VOC_DESCRIPTION,
        PROBLEM_DESCRIPTION,
        CUSTOMER_ADDRESS,
        CUSTOMER_PINCODE,
        CUSTOMER_STATE_ID,
        CUSTOMER_CITY_ID,
        CUSTOMER_PHONE,
        REGISTERED_BY,
        REGISTERED_BY_USERNAME,
        REGISTERED_AT,
        SLA_48H_EXPIRES_AT,
        IDEMPOTENCY_KEY
      ) VALUES (
        :requestId,
        :jobNumber,
        :customerId,
        :brandId,
        :productId,
        :modelId,
        :serialNumber,
        :purchaseDate,
        :invoiceNo,
        :dealerName,
        :callType,
        :serviceType,
        :status,
        :warrantyStatus,
        :assignedLocationId,
        :assignmentSource,
        :assignmentFailedReason,
        :vocId,
        :vocDescription,
        :problemDescription,
        :customerAddress,
        :customerPincode,
        :customerStateId,
        :customerCityId,
        :customerPhone,
        :registeredBy,
        :registeredByUsername,
        SYSTIMESTAMP,
        :sla48hExpiresAt,
        :idempotencyKey
      )
    `;

    await conn.execute(insertSql, {
      requestId,
      jobNumber: data.jobNumber,
      customerId: data.customerId,
      brandId: data.brandId,
      productId: data.productId,
      modelId: data.modelId,
      serialNumber: data.serialNumber || null,
      purchaseDate: data.purchaseDate || null,
      invoiceNo: data.invoiceNo || null,
      dealerName: data.dealerName || null,
      callType: data.callType,
      serviceType: data.serviceType,
      status: data.status,
      warrantyStatus: data.warrantyStatus,
      assignedLocationId: data.assignedLocationId || null,
      assignmentSource: data.assignmentSource || (data.assignedLocationId ? 'AUTOMATIC_DEFAULT_ASF' : 'UNASSIGNED_PENDING'),
      assignmentFailedReason: data.assignmentFailedReason || null,
      vocId: data.vocId || null,
      vocDescription: data.vocDescription || null,
      problemDescription: data.problemDescription || null,
      customerAddress: data.customerAddress || null,
      customerPincode: data.customerPincode || null,
      customerStateId: data.customerStateId || null,
      customerCityId: data.customerCityId || null,
      customerPhone: data.customerPhone || null,
      registeredBy: data.registeredBy || null,
      registeredByUsername: data.registeredByUsername || null,
      sla48hExpiresAt: data.sla48hExpiresAt || null,
      idempotencyKey: data.idempotencyKey || null,
    });

    const record = await this.findById(requestId, conn);
    if (!record) {
      throw new Error(`Failed to retrieve newly inserted service request: ${requestId}`);
    }
    return record;
  }

  async findById(
    requestId: string,
    conn?: oracledb.Connection
  ): Promise<ServiceRequestWithRelationsRecord | null> {
    const shouldClose = !conn;
    const connection = conn || (await getOracleConnection());

    try {
      const sql = `${BASE_SELECT_SQL} WHERE sr.REQUEST_ID = :requestId`;
      const result = await connection.execute(sql, { requestId }, { outFormat: oracledb.OUT_FORMAT_OBJECT });
      if (!result.rows || result.rows.length === 0) return null;
      return mapRowToServiceRequest(result.rows[0]);
    } finally {
      if (shouldClose) await connection.close();
    }
  }

  async findByJobNumber(
    jobNumber: string,
    conn?: oracledb.Connection
  ): Promise<ServiceRequestWithRelationsRecord | null> {
    const shouldClose = !conn;
    const connection = conn || (await getOracleConnection());

    try {
      const sql = `${BASE_SELECT_SQL} WHERE UPPER(sr.JOB_NUMBER) = :jobNumber`;
      const result = await connection.execute(
        sql,
        { jobNumber: jobNumber.trim().toUpperCase() },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );
      if (!result.rows || result.rows.length === 0) return null;
      return mapRowToServiceRequest(result.rows[0]);
    } finally {
      if (shouldClose) await connection.close();
    }
  }

  async findByIdempotencyKey(
    idempotencyKey: string,
    conn?: oracledb.Connection
  ): Promise<ServiceRequestWithRelationsRecord | null> {
    const shouldClose = !conn;
    const connection = conn || (await getOracleConnection());

    try {
      const sql = `${BASE_SELECT_SQL} WHERE sr.IDEMPOTENCY_KEY = :idempotencyKey`;
      const result = await connection.execute(
        sql,
        { idempotencyKey },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );
      if (!result.rows || result.rows.length === 0) return null;
      return mapRowToServiceRequest(result.rows[0]);
    } finally {
      if (shouldClose) await connection.close();
    }
  }

  /**
   * Search service requests by job number, customer mobile, or product serial number.
   */
  async searchRequests(options: {
    q?: string;
    jobNumber?: string;
    mobile?: string;
    serialNumber?: string;
    customerId?: string;
    status?: string;
    tab?: 'all' | 'new_registered' | 'assigned_asf' | 'in_progress' | 'closed' | string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResult<ServiceRequestWithRelationsRecord>> {
    const page = Math.max(1, options.page || 1);
    const limit = Math.min(50, Math.max(1, options.limit || 10));
    const offset = (page - 1) * limit;

    const conn = await getOracleConnection();
    try {
      const binds: Record<string, any> = {};
      const whereClauses: string[] = ['1=1'];

      if (options.q && options.q.trim()) {
        const query = options.q.trim();
        const norm = normalizeIndianMobile(query);
        binds.queryUpper = `%${query.toUpperCase()}%`;
        let qClause = '(UPPER(sr.JOB_NUMBER) LIKE :queryUpper OR UPPER(sr.SERIAL_NUMBER) LIKE :queryUpper)';
        if (norm) {
          binds.normPhone = `%${norm}%`;
          qClause += ' OR (c.NORMALIZED_MOBILE LIKE :normPhone OR sr.CUSTOMER_PHONE LIKE :normPhone)';
        }
        whereClauses.push(`(${qClause})`);
      }

      if (options.jobNumber && options.jobNumber.trim()) {
        binds.jobNumber = `%${options.jobNumber.trim().toUpperCase()}%`;
        whereClauses.push('UPPER(sr.JOB_NUMBER) LIKE :jobNumber');
      }

      if (options.mobile && options.mobile.trim()) {
        const norm = normalizeIndianMobile(options.mobile.trim());
        binds.mobile = `%${norm || options.mobile.trim()}%`;
        whereClauses.push('(c.NORMALIZED_MOBILE LIKE :mobile OR sr.CUSTOMER_PHONE LIKE :mobile)');
      }

      if (options.serialNumber && options.serialNumber.trim()) {
        binds.serialNumber = `%${options.serialNumber.trim().toUpperCase()}%`;
        whereClauses.push('UPPER(sr.SERIAL_NUMBER) LIKE :serialNumber');
      }

      if (options.customerId) {
        binds.customerId = options.customerId;
        whereClauses.push('sr.CUSTOMER_ID = :customerId');
      }

      if (options.tab) {
        if (options.tab === 'new_registered') {
          whereClauses.push("sr.STATUS = 'REGISTERED' AND sr.ASSIGNED_LOCATION_ID IS NULL");
        } else if (options.tab === 'assigned_asf') {
          whereClauses.push("sr.ASSIGNED_LOCATION_ID IS NOT NULL AND sr.STATUS NOT IN ('CLOSED', 'CANCELLED', 'REPLACED')");
        } else if (options.tab === 'in_progress') {
          whereClauses.push("sr.STATUS IN ('ACKNOWLEDGED', 'APPOINTMENT_SCHEDULED', 'TECHNICIAN_CHECKED_IN', 'IN_PROGRESS_REPAIR', 'PENDING_SPARE_PART', 'PART_DISPATCHED_TO_ASF', 'PENDING_SPECIAL_PART_ESTIMATE', 'SPECIAL_PART_ESTIMATE_PROVIDED', 'CALL_CLOSURE_SUBMITTED')");
        } else if (options.tab === 'closed') {
          whereClauses.push("sr.STATUS IN ('CLOSED', 'REPLACED', 'CANCELLED')");
        } else if (options.tab === 'all') {
          // No status restriction
        }
      } else if (options.status) {
        binds.status = options.status;
        whereClauses.push('sr.STATUS = :status');
      }

      const whereSql = `WHERE ${whereClauses.join(' AND ')}`;

      const countSql = `
        SELECT COUNT(*) AS CNT
        FROM SERVICE_REQUESTS sr
        JOIN CUSTOMERS c ON sr.CUSTOMER_ID = c.CUSTOMER_ID
        ${whereSql}
      `;

      const countRes = await conn.execute<{ CNT: number }>(countSql, binds, {
        outFormat: oracledb.OUT_FORMAT_OBJECT,
      });
      const total = countRes.rows?.[0]?.CNT ?? 0;

      const dataSql = `
        ${BASE_SELECT_SQL}
        ${whereSql}
        ORDER BY sr.REGISTERED_AT DESC, sr.REQUEST_ID ASC
        OFFSET :offset ROWS FETCH NEXT :limit ROWS ONLY
      `;

      const dataRes = await conn.execute(
        dataSql,
        { ...binds, offset, limit },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );

      const items = (dataRes.rows || []).map(mapRowToServiceRequest);

      return {
        items,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      };
    } finally {
      await conn.close();
    }
  }

  /**
   * List recent complaints lodged, optionally filtered by status or customer.
   */
  async listRecent(options?: {
    limit?: number;
    customerId?: string;
    status?: string;
  }): Promise<ServiceRequestWithRelationsRecord[]> {
    const limit = Math.min(50, Math.max(1, options?.limit || 10));
    const conn = await getOracleConnection();

    try {
      const binds: Record<string, any> = { limit };
      const whereClauses: string[] = ['1=1'];

      if (options?.customerId) {
        binds.customerId = options.customerId;
        whereClauses.push('sr.CUSTOMER_ID = :customerId');
      }

      if (options?.status) {
        binds.status = options.status;
        whereClauses.push('sr.STATUS = :status');
      }

      const sql = `
        ${BASE_SELECT_SQL}
        WHERE ${whereClauses.join(' AND ')}
        ORDER BY sr.REGISTERED_AT DESC
        FETCH FIRST :limit ROWS ONLY
      `;

      const result = await conn.execute(sql, binds, { outFormat: oracledb.OUT_FORMAT_OBJECT });
      return (result.rows || []).map(mapRowToServiceRequest);
    } finally {
      await conn.close();
    }
  }

  /**
   * Checks for duplicate open complaints by customer mobile, serial number, or customer ID.
   */
  async findDuplicateComplaints(params: {
    mobile?: string;
    serialNumber?: string;
    customerId?: string;
    modelId?: string;
  }): Promise<ServiceRequestWithRelationsRecord[]> {
    const conn = await getOracleConnection();
    try {
      const orClauses: string[] = [];
      const binds: Record<string, any> = {};

      if (params.mobile && params.mobile.trim()) {
        const norm = normalizeIndianMobile(params.mobile.trim());
        binds.mobile = `%${norm || params.mobile.trim()}%`;
        orClauses.push('(c.NORMALIZED_MOBILE LIKE :mobile OR sr.CUSTOMER_PHONE LIKE :mobile)');
      }

      if (params.serialNumber && params.serialNumber.trim()) {
        binds.serialUpper = params.serialNumber.trim().toUpperCase();
        orClauses.push('UPPER(sr.SERIAL_NUMBER) = :serialUpper');
      }

      if (params.customerId) {
        binds.customerId = params.customerId;
        orClauses.push('sr.CUSTOMER_ID = :customerId');
      }

      if (orClauses.length === 0) {
        return [];
      }

      const sql = `
        ${BASE_SELECT_SQL}
        WHERE sr.STATUS NOT IN ('CLOSED', 'CANCELLED', 'REPLACED')
          AND (${orClauses.join(' OR ')})
        ORDER BY sr.REGISTERED_AT DESC
        FETCH FIRST 10 ROWS ONLY
      `;

      const result = await conn.execute(sql, binds, { outFormat: oracledb.OUT_FORMAT_OBJECT });
      return (result.rows || []).map(mapRowToServiceRequest);
    } finally {
      await conn.close();
    }
  }

  /**
   * Acknowledges a complaint by an ASF manager or Admin (Step A), setting ACKNOWLEDGED_AT and ACKNOWLEDGED_BY.
   */
  async acknowledgeServiceRequest(
    requestId: string,
    actorUserId: string,
    actorUsername: string,
    conn?: oracledb.Connection
  ): Promise<ServiceRequestWithRelationsRecord> {
    const shouldClose = !conn;
    const connection = conn || (await getOracleConnection());

    try {
      const sql = `
        UPDATE SERVICE_REQUESTS
        SET STATUS = 'ACKNOWLEDGED',
            ACKNOWLEDGED_AT = NVL(ACKNOWLEDGED_AT, SYSTIMESTAMP),
            ACKNOWLEDGED_BY = :actorUserId,
            ACKNOWLEDGED_BY_USERNAME = :actorUsername,
            VERSION_NO = VERSION_NO + 1,
            UPDATED_AT = SYSTIMESTAMP
        WHERE REQUEST_ID = :requestId
      `;

      await connection.execute(
        sql,
        { requestId, actorUserId, actorUsername },
        { autoCommit: shouldClose }
      );

      const updated = await this.findById(requestId, connection);
      if (!updated) throw new Error(`Service request not found after acknowledge: ${requestId}`);
      return updated;
    } finally {
      if (shouldClose) await connection.close();
    }
  }

  /**
   * Records a reassignment request / rejection by an ASF manager with reason and remarks.
   */
  async requestReassignment(
    requestId: string,
    reason: string,
    remarks: string,
    actorUserId: string,
    conn?: oracledb.Connection
  ): Promise<ServiceRequestWithRelationsRecord> {
    const shouldClose = !conn;
    const connection = conn || (await getOracleConnection());

    try {
      const sql = `
        UPDATE SERVICE_REQUESTS
        SET REASSIGNMENT_REQUESTED = 'Y',
            REASSIGNMENT_REASON = :reason,
            REASSIGNMENT_REMARKS = :remarks,
            REASSIGNMENT_REQUESTED_BY = :actorUserId,
            REASSIGNMENT_REQUESTED_AT = SYSTIMESTAMP,
            VERSION_NO = VERSION_NO + 1,
            UPDATED_AT = SYSTIMESTAMP
        WHERE REQUEST_ID = :requestId
      `;

      await connection.execute(
        sql,
        { requestId, reason, remarks, actorUserId },
        { autoCommit: shouldClose }
      );

      const updated = await this.findById(requestId, connection);
      if (!updated) throw new Error(`Service request not found after requesting reassignment: ${requestId}`);
      return updated;
    } finally {
      if (shouldClose) await connection.close();
    }
  }

  /**
   * Reassigns a service request to a new ASF location (Admin only).
   */
  async reassignAsf(
    requestId: string,
    newLocationId: string,
    _actorUserId: string,
    _actorUsername: string,
    _remarks?: string,
    options?: {
      preserveAssignment?: boolean;
      targetStatus?: ServiceRequestStatus;
    },
    conn?: oracledb.Connection
  ): Promise<ServiceRequestWithRelationsRecord> {
    const shouldClose = !conn;
    const connection = conn || (await getOracleConnection());

    try {
      const preserve = options?.preserveAssignment === true;
      const targetStatus = options?.targetStatus;

      const sql = preserve
        ? `
        UPDATE SERVICE_REQUESTS
        SET ASSIGNED_LOCATION_ID = :newLocationId,
            ${targetStatus ? "STATUS = :targetStatus," : ''}
            ASSIGNMENT_SOURCE = 'REASSIGNMENT',
            REASSIGNMENT_REQUESTED = 'N',
            REASSIGNMENT_REASON = NULL,
            REASSIGNMENT_REMARKS = NULL,
            REASSIGNMENT_REQUESTED_BY = NULL,
            REASSIGNMENT_REQUESTED_AT = NULL,
            ASSIGNMENT_FAILED_REASON = NULL,
            VERSION_NO = VERSION_NO + 1,
            UPDATED_AT = SYSTIMESTAMP
        WHERE REQUEST_ID = :requestId
      `
        : `
        UPDATE SERVICE_REQUESTS
        SET ASSIGNED_LOCATION_ID = :newLocationId,
            STATUS = 'ASSIGNED_TO_ASF',
            ASSIGNMENT_SOURCE = 'REASSIGNMENT',
            REASSIGNMENT_REQUESTED = 'N',
            REASSIGNMENT_REASON = NULL,
            REASSIGNMENT_REMARKS = NULL,
            REASSIGNMENT_REQUESTED_BY = NULL,
            REASSIGNMENT_REQUESTED_AT = NULL,
            ACKNOWLEDGED_AT = NULL,
            ACKNOWLEDGED_BY = NULL,
            ACKNOWLEDGED_BY_USERNAME = NULL,
            ASSIGNED_ENGINEER_ID = NULL,
            APPOINTMENT_DATE = NULL,
            APPOINTMENT_SLOT = NULL,
            ASSIGNMENT_FAILED_REASON = NULL,
            VERSION_NO = VERSION_NO + 1,
            UPDATED_AT = SYSTIMESTAMP
        WHERE REQUEST_ID = :requestId
      `;

      const binds: Record<string, any> = { requestId, newLocationId };
      if (preserve && targetStatus) {
        binds.targetStatus = targetStatus;
      }

      await connection.execute(
        sql,
        binds,
        { autoCommit: shouldClose }
      );

      const updated = await this.findById(requestId, connection);
      if (!updated) throw new Error(`Service request not found after reassigning ASF: ${requestId}`);
      return updated;
    } finally {
      if (shouldClose) await connection.close();
    }
  }

  /**
   * Executes the single-commit dispatch updates on a service request within an active transaction.
   */
  async dispatchServiceRequest(
    params: {
      requestId: string;
      appointmentDate: Date;
      appointmentSlot: string;
      engineerId: string;
      locationId?: string;
      travelDistanceKm?: number;
      areaType?: 'LOCAL' | 'UPCOUNTRY';
    },
    conn: oracledb.Connection
  ): Promise<void> {
    const sql = `
      UPDATE SERVICE_REQUESTS
      SET 
        STATUS = 'APPOINTMENT_SCHEDULED',
        ASSIGNED_ENGINEER_ID = :engineerId,
        ASSIGNED_LOCATION_ID = COALESCE(:locationId, ASSIGNED_LOCATION_ID),
        APPOINTMENT_DATE = :appointmentDate,
        APPOINTMENT_SLOT = :appointmentSlot,
        TRAVEL_DISTANCE_KM = :travelDistanceKm,
        AREA_TYPE = :areaType,
        ACKNOWLEDGED_AT = COALESCE(ACKNOWLEDGED_AT, SYSTIMESTAMP),
        VERSION_NO = VERSION_NO + 1,
        UPDATED_AT = SYSTIMESTAMP
      WHERE REQUEST_ID = :requestId
    `;

    await conn.execute(sql, {
      requestId: params.requestId,
      engineerId: params.engineerId,
      locationId: params.locationId || null,
      appointmentDate: params.appointmentDate,
      appointmentSlot: params.appointmentSlot,
      travelDistanceKm: params.travelDistanceKm != null ? params.travelDistanceKm : null,
      areaType: params.areaType || null,
    });
  }

  /**
   * Transitions service request to TECHNICIAN_CHECKED_IN upon successful customer OTP verification.
   */
  async updateCheckIn(requestId: string, conn: oracledb.Connection): Promise<void> {
    const sql = `
      UPDATE SERVICE_REQUESTS
      SET 
        STATUS = 'TECHNICIAN_CHECKED_IN',
        CHECKED_IN_AT = SYSTIMESTAMP,
        VERSION_NO = VERSION_NO + 1,
        UPDATED_AT = SYSTIMESTAMP
      WHERE REQUEST_ID = :requestId
    `;
    await conn.execute(sql, { requestId });
  }

  /**
   * Marks a service request as having breached the 48-hour acknowledgement threshold.
   * Returns true if the breach flag was transitioned from 'N' to 'Y', false if already marked.
   */
  async markSlaBreach(requestId: string, conn: oracledb.Connection): Promise<boolean> {
    const sql = `
      UPDATE SERVICE_REQUESTS
      SET 
        SLA_BREACHED_48H = 'Y',
        SLA_BREACHED_48H_AT = SYSTIMESTAMP,
        UPDATED_AT = SYSTIMESTAMP
      WHERE REQUEST_ID = :requestId AND SLA_BREACHED_48H = 'N'
    `;
    const res = await conn.execute(sql, { requestId });
    return Boolean(res.rowsAffected && res.rowsAffected > 0);
  }

  /**
   * Marks a service request as having breached the 168-hour closure threshold.
   * Returns true if the breach flag was transitioned from 'N' to 'Y', false if already marked.
   */
  async mark168hSlaBreach(requestId: string, conn: oracledb.Connection): Promise<boolean> {
    const sql = `
      UPDATE SERVICE_REQUESTS
      SET 
        SLA_BREACHED_168H = 'Y',
        SLA_BREACHED_168H_AT = SYSTIMESTAMP,
        UPDATED_AT = SYSTIMESTAMP
      WHERE REQUEST_ID = :requestId AND SLA_BREACHED_168H = 'N'
    `;
    const res = await conn.execute(sql, { requestId });
    return Boolean(res.rowsAffected && res.rowsAffected > 0);
  }

  /**
   * Updates diagnosis on a service request and transitions status to IN_PROGRESS_REPAIR.
   */
  async updateDiagnosis(
    params: {
      requestId: string;
      faultId: string;
      defectId?: string;
      voeDescription: string;
      observations?: string;
      diagnosedBy: string;
    },
    conn: oracledb.Connection
  ): Promise<void> {
    const sql = `
      UPDATE SERVICE_REQUESTS
      SET 
        STATUS = 'IN_PROGRESS_REPAIR',
        FAULT_ID = :faultId,
        DEFECT_ID = :defectId,
        VOE_DESCRIPTION = :voeDescription,
        OBSERVATIONS = :observations,
        DIAGNOSED_AT = SYSTIMESTAMP,
        DIAGNOSED_BY = :diagnosedBy,
        VERSION_NO = VERSION_NO + 1,
        UPDATED_AT = SYSTIMESTAMP
      WHERE REQUEST_ID = :requestId
    `;
    await conn.execute(sql, {
      requestId: params.requestId,
      faultId: params.faultId,
      defectId: params.defectId || null,
      voeDescription: params.voeDescription,
      observations: params.observations || null,
      diagnosedBy: params.diagnosedBy,
    });
  }

  /**
   * Updates repair outcome, action, and resulting state on a service request.
   */
  async updateRepairAction(
    params: {
      requestId: string;
      targetStatus: ServiceRequestStatus;
      repairCodeId: string;
      repairAction: string;
      repairRemarks?: string;
      repairAt?: 'ON_SITE' | 'IN_HOUSE';
      replacementReason?: string;
      replacementRemarks?: string;
      cancellationReason?: string;
      cancellationRemarks?: string;
      specialPartRemarks?: string;
      repairedBy: string;
    },
    conn: oracledb.Connection
  ): Promise<void> {
    const sql = `
      UPDATE SERVICE_REQUESTS
      SET 
        STATUS = :targetStatus,
        REPAIR_CODE_ID = :repairCodeId,
        REPAIR_ACTION = :repairAction,
        REPAIR_REMARKS = :repairRemarks,
        REPAIR_AT = :repairAt,
        REPLACEMENT_REASON = :replacementReason,
        REPLACEMENT_REMARKS = :replacementRemarks,
        CANCELLATION_REASON = :cancellationReason,
        CANCELLATION_REMARKS = :cancellationRemarks,
        SPECIAL_PART_ESTIMATE_REMARKS = :specialPartRemarks,
        REPAIRED_AT = SYSTIMESTAMP,
        REPAIRED_BY = :repairedBy,
        VERSION_NO = VERSION_NO + 1,
        UPDATED_AT = SYSTIMESTAMP
      WHERE REQUEST_ID = :requestId
    `;
    await conn.execute(sql, {
      requestId: params.requestId,
      targetStatus: params.targetStatus,
      repairCodeId: params.repairCodeId,
      repairAction: params.repairAction,
      repairRemarks: params.repairRemarks || null,
      repairAt: params.repairAt || 'ON_SITE',
      replacementReason: params.replacementReason || null,
      replacementRemarks: params.replacementRemarks || null,
      cancellationReason: params.cancellationReason || null,
      cancellationRemarks: params.cancellationRemarks || null,
      specialPartRemarks: params.specialPartRemarks || null,
      repairedBy: params.repairedBy,
    });
  }

  /**
   * Sets warehouse quotation amount on special-part estimate and moves to SPECIAL_PART_ESTIMATE_PROVIDED.
   */
  async updateSpecialPartQuotation(
    params: {
      requestId: string;
      estimateAmount: number;
      remarks?: string;
    },
    conn: oracledb.Connection
  ): Promise<void> {
    const sql = `
      UPDATE SERVICE_REQUESTS
      SET 
        STATUS = 'SPECIAL_PART_ESTIMATE_PROVIDED',
        SPECIAL_PART_ESTIMATE_AMOUNT = :estimateAmount,
        SPECIAL_PART_ESTIMATE_REMARKS = COALESCE(:remarks, SPECIAL_PART_ESTIMATE_REMARKS),
        TOTAL_ESTIMATE_AMOUNT = :estimateAmount + LABOR_CHARGE,
        VERSION_NO = VERSION_NO + 1,
        UPDATED_AT = SYSTIMESTAMP
      WHERE REQUEST_ID = :requestId
    `;
    await conn.execute(sql, {
      requestId: params.requestId,
      estimateAmount: params.estimateAmount,
      remarks: params.remarks || null,
    });
  }

  /**
   * Records customer decision on special-part estimate and updates state.
   */
  async updateSpecialPartDecision(
    params: {
      requestId: string;
      targetStatus: ServiceRequestStatus;
      approvedBy: string;
    },
    conn: oracledb.Connection
  ): Promise<void> {
    const sql = `
      UPDATE SERVICE_REQUESTS
      SET 
        STATUS = :targetStatus,
        SPECIAL_PART_APPROVED_AT = SYSTIMESTAMP,
        SPECIAL_PART_APPROVED_BY = :approvedBy,
        VERSION_NO = VERSION_NO + 1,
        UPDATED_AT = SYSTIMESTAMP
      WHERE REQUEST_ID = :requestId
    `;
    await conn.execute(sql, {
      requestId: params.requestId,
      targetStatus: params.targetStatus,
      approvedBy: params.approvedBy,
    });
  }

  /**
   * Updates parts total charge and recalculates total estimate amount atomically.
   */
  async updateFinancialCharges(
    params: {
      requestId: string;
      partsTotalCharge: number;
      laborCharge?: number;
    },
    conn: oracledb.Connection
  ): Promise<void> {
    const sql = `
      UPDATE SERVICE_REQUESTS
      SET 
        PARTS_TOTAL_CHARGE = :partsTotalCharge,
        LABOR_CHARGE = NVL(:laborCharge, LABOR_CHARGE),
        TOTAL_ESTIMATE_AMOUNT = :partsTotalCharge + NVL(:laborCharge, LABOR_CHARGE),
        VERSION_NO = VERSION_NO + 1,
        UPDATED_AT = SYSTIMESTAMP
      WHERE REQUEST_ID = :requestId
    `;
    await conn.execute(sql, {
      requestId: params.requestId,
      partsTotalCharge: params.partsTotalCharge,
      laborCharge: { val: params.laborCharge != null ? params.laborCharge : null, type: oracledb.NUMBER },
    });
  }

  /**
   * Updates status of service request with version increment.
   */
  async updateStatus(
    requestId: string,
    targetStatus: ServiceRequestStatus,
    conn: oracledb.Connection
  ): Promise<void> {
    const sql = `
      UPDATE SERVICE_REQUESTS
      SET 
        STATUS = :targetStatus,
        VERSION_NO = VERSION_NO + 1,
        UPDATED_AT = SYSTIMESTAMP
      WHERE REQUEST_ID = :requestId
    `;
    await conn.execute(sql, { requestId, targetStatus });
  }

  /**
   * Permanently closes service request on Happy Code verification or supervisor override.
   */
  async closeServiceRequest(
    params: {
      requestId: string;
      closedBy: string;
      supervisorOverrideReason?: string;
    },
    conn: oracledb.Connection
  ): Promise<void> {
    const sql = `
      UPDATE SERVICE_REQUESTS
      SET 
        STATUS = 'CLOSED',
        CLOSED_AT = SYSTIMESTAMP,
        CLOSED_BY = :closedBy,
        SUPERVISOR_OVERRIDE_REASON = :supervisorOverrideReason,
        VERSION_NO = VERSION_NO + 1,
        UPDATED_AT = SYSTIMESTAMP
      WHERE REQUEST_ID = :requestId
    `;
    await conn.execute(sql, {
      requestId: params.requestId,
      closedBy: params.closedBy,
      supervisorOverrideReason: params.supervisorOverrideReason || null,
    });
  }

  /**
   * Records engineer repair escalation with Happy Code verification metadata.
   */
  async recordRepairEscalation(
    params: {
      requestId: string;
      escalationReason: string;
      escalatedBy: string;
    },
    conn: oracledb.Connection
  ): Promise<void> {
    const sql = `
      UPDATE SERVICE_REQUESTS
      SET 
        STATUS = 'REPAIR_ESCALATED',
        ESCALATION_REASON = :escalationReason,
        ESCALATED_AT = SYSTIMESTAMP,
        ESCALATED_BY = :escalatedBy,
        VERSION_NO = VERSION_NO + 1,
        UPDATED_AT = SYSTIMESTAMP
      WHERE REQUEST_ID = :requestId
    `;
    await conn.execute(sql, {
      requestId: params.requestId,
      escalationReason: params.escalationReason,
      escalatedBy: params.escalatedBy,
    });
  }

  /**
   * Atomically closes original service request as ESCALATED_TO_REPLACEMENT.
   */
  async closeEscalatedToReplacement(
    params: {
      requestId: string;
      closedBy: string;
    },
    conn: oracledb.Connection
  ): Promise<void> {
    const sql = `
      UPDATE SERVICE_REQUESTS
      SET 
        STATUS = 'ESCALATED_TO_REPLACEMENT',
        CLOSED_AT = SYSTIMESTAMP,
        CLOSED_BY = :closedBy,
        VERSION_NO = VERSION_NO + 1,
        UPDATED_AT = SYSTIMESTAMP
      WHERE REQUEST_ID = :requestId
    `;
    await conn.execute(sql, {
      requestId: params.requestId,
      closedBy: params.closedBy,
    });
  }

  /**
   * Permanently cancels service request on supervisor approval.
   */
  async cancelServiceRequest(
    params: {
      requestId: string;
      cancelledBy: string;
      cancellationReason?: string;
      cancellationRemarks?: string;
    },
    conn: oracledb.Connection
  ): Promise<void> {
    const sql = `
      UPDATE SERVICE_REQUESTS
      SET 
        STATUS = 'CANCELLED',
        CANCELLED_AT = SYSTIMESTAMP,
        CANCELLED_BY = :cancelledBy,
        CANCELLATION_REASON = COALESCE(:cancellationReason, CANCELLATION_REASON),
        CANCELLATION_REMARKS = COALESCE(:cancellationRemarks, CANCELLATION_REMARKS),
        VERSION_NO = VERSION_NO + 1,
        UPDATED_AT = SYSTIMESTAMP
      WHERE REQUEST_ID = :requestId
    `;
    await conn.execute(sql, {
      requestId: params.requestId,
      cancelledBy: params.cancelledBy,
      cancellationReason: params.cancellationReason || null,
      cancellationRemarks: params.cancellationRemarks || null,
    });
  }

  /**
   * Approves product replacement and stores official approval number.
   */
  async approveReplacement(
    params: {
      requestId: string;
      approvalNumber: string;
    },
    conn: oracledb.Connection
  ): Promise<void> {
    const sql = `
      UPDATE SERVICE_REQUESTS
      SET 
        STATUS = 'REPLACEMENT_APPROVED',
        REPLACEMENT_APPROVAL_NO = :approvalNumber,
        VERSION_NO = VERSION_NO + 1,
        UPDATED_AT = SYSTIMESTAMP
      WHERE REQUEST_ID = :requestId
    `;
    await conn.execute(sql, {
      requestId: params.requestId,
      approvalNumber: params.approvalNumber,
    });
  }

  /**
   * Finds unacknowledged requests that exceeded 48 hours for batch SLA evaluation.
   */
  async findUnacknowledgedSlaBreaches(conn: oracledb.Connection): Promise<ServiceRequestWithRelationsRecord[]> {
    const sql = `
      ${BASE_SELECT_SQL}
      WHERE sr.STATUS IN ('REGISTERED', 'ASSIGNED_TO_ASF')
        AND sr.ACKNOWLEDGED_AT IS NULL
        AND SYSTIMESTAMP > sr.SLA_48H_EXPIRES_AT
        AND sr.SLA_BREACHED_48H = 'N'
      FOR UPDATE OF sr.REQUEST_ID SKIP LOCKED
    `;
    const result = await conn.execute(sql, {}, { outFormat: oracledb.OUT_FORMAT_OBJECT });
    return (result.rows || []).map(mapRowToServiceRequest);
  }

  /**
   * Finds unclosed requests exceeding 168 hours (7 days) without closure for SLA evaluation.
   * Concurrency-safe: utilizes row locks (FOR UPDATE OF sr.REQUEST_ID SKIP LOCKED).
   * Pauses during PNA spare part transit and special part customer estimates per Decision 2.2.
   */
  async findUnclosed168hSlaBreaches(conn: oracledb.Connection): Promise<ServiceRequestWithRelationsRecord[]> {
    const sql = `
      ${BASE_SELECT_SQL}
      WHERE sr.STATUS NOT IN ('CLOSED', 'CANCELLED', 'REPLACED')
        AND sr.STATUS NOT IN ('PENDING_SPARE_PART', 'PENDING_SPECIAL_PART_ESTIMATE')
        AND sr.CREATED_AT < SYSTIMESTAMP - INTERVAL '7' DAY
        AND sr.SLA_BREACHED_168H = 'N'
      FOR UPDATE OF sr.REQUEST_ID SKIP LOCKED
    `;
    const result = await conn.execute(sql, {}, { outFormat: oracledb.OUT_FORMAT_OBJECT });
    return (result.rows || []).map(mapRowToServiceRequest);
  }

  /**
   * Queries the ASF incoming work queue with role scoping, status views, SLA countdown, and search.
   */
  async queryAsfQueue(
    filters: {
      view?:
      | 'all'
      | 'unacknowledged'
      | 'ready_to_assign'
      | 'today_appointments'
      | 'assigned_technicians'
      | 'scheduled'
      | 'awaiting_checkin'
      | 'checked_in'
      | 'diagnosis_repair'
      | 'parts_pending'
      | 'parts_dispatched'
      | 'awaiting_verification'
      | 'overdue'
      | 'assignment_required';
      locationId?: string;
      assignedEngineerId?: string;
      productId?: string;
      status?: string;
      startDate?: string;
      endDate?: string;
      q?: string;
      page?: number;
      limit?: number;
    },
    actorLocationId?: string,
    isAdmin = false,
    isCentralized = true,
    isEngineerOnly = false
  ): Promise<PaginatedResult<ServiceRequestWithRelationsRecord>> {
    const page = Math.max(1, filters.page || 1);
    const limit = Math.min(100, Math.max(1, filters.limit || 20));
    const offset = (page - 1) * limit;

    const conn = await getOracleConnection();
    try {
      const binds: Record<string, any> = {};
      const whereClauses: string[] = ['1=1'];

      // Location scoping & Role Isolation
      if (isEngineerOnly) {
        // Strict Engineer isolation: MUST only see jobs assigned to their engineer ID
        if (filters.assignedEngineerId) {
          binds.actorEngineerId = filters.assignedEngineerId;
          whereClauses.push('sr.ASSIGNED_ENGINEER_ID = :actorEngineerId');
        } else {
          whereClauses.push('1=0');
        }
      } else if (isAdmin || isCentralized) {
        // Centralized visibility for ASF managers and Admin across all ASFs
        if (filters.locationId) {
          binds.filterLocId = filters.locationId;
          whereClauses.push('sr.ASSIGNED_LOCATION_ID = :filterLocId');
        }
      } else {
        // Non-centralized, location-scoped
        if (filters.view === 'assignment_required') {
          if (actorLocationId) {
            binds.actorLocId = actorLocationId;
            whereClauses.push('(sr.ASSIGNED_LOCATION_ID = :actorLocId OR sr.ASSIGNED_LOCATION_ID IS NULL)');
          }
        } else if (actorLocationId) {
          binds.actorLocId = actorLocationId;
          whereClauses.push('sr.ASSIGNED_LOCATION_ID = :actorLocId');
        } else {
          whereClauses.push('1=0');
        }
      }

      // Filter views
      if (filters.view === 'unacknowledged') {
        whereClauses.push("sr.ACKNOWLEDGED_AT IS NULL AND sr.STATUS IN ('REGISTERED', 'ASSIGNED_TO_ASF')");
      } else if (filters.view === 'ready_to_assign') {
        whereClauses.push("sr.STATUS IN ('REGISTERED', 'ASSIGNED_TO_ASF', 'ACKNOWLEDGED') AND sr.ASSIGNED_ENGINEER_ID IS NULL");
      } else if (filters.view === 'today_appointments') {
        whereClauses.push("TRUNC(CAST(sr.APPOINTMENT_DATE AS DATE)) = TRUNC(SYSDATE) AND sr.STATUS NOT IN ('CLOSED', 'CANCELLED', 'REPLACED')");
      } else if (filters.view === 'assigned_technicians') {
        whereClauses.push("sr.ASSIGNED_ENGINEER_ID IS NOT NULL AND sr.STATUS NOT IN ('CLOSED', 'CANCELLED', 'REPLACED')");
      } else if (filters.view === 'scheduled' || filters.view === 'awaiting_checkin') {
        whereClauses.push("sr.STATUS = 'APPOINTMENT_SCHEDULED'");
      } else if (filters.view === 'checked_in') {
        whereClauses.push("sr.STATUS = 'TECHNICIAN_CHECKED_IN'");
      } else if (filters.view === 'diagnosis_repair') {
        whereClauses.push("sr.STATUS IN ('TECHNICIAN_CHECKED_IN', 'IN_PROGRESS_REPAIR')");
      } else if (filters.view === 'parts_pending') {
        whereClauses.push("sr.STATUS IN ('PENDING_SPARE_PART', 'PENDING_SPECIAL_PART_ESTIMATE', 'SPECIAL_PART_ESTIMATE_PROVIDED')");
      } else if (filters.view === 'parts_dispatched') {
        whereClauses.push("EXISTS (SELECT 1 FROM STOCK_DISPATCHES sd WHERE sd.REQUEST_ID = sr.REQUEST_ID AND sd.STATUS = 'IN_TRANSIT')");
      } else if (filters.view === 'awaiting_verification') {
        whereClauses.push("sr.STATUS = 'CALL_CLOSURE_SUBMITTED'");
      } else if (filters.view === 'overdue') {
        whereClauses.push("(sr.SLA_BREACHED_48H = 'Y' OR (sr.ACKNOWLEDGED_AT IS NULL AND SYSTIMESTAMP > sr.SLA_48H_EXPIRES_AT) OR sr.SLA_BREACHED_168H = 'Y')");
      } else if (filters.view === 'assignment_required') {
        whereClauses.push(
          "(sr.ASSIGNED_LOCATION_ID IS NULL OR sr.REASSIGNMENT_REQUESTED = 'Y' OR sr.ASSIGNMENT_FAILED_REASON IS NOT NULL) AND sr.STATUS NOT IN ('CLOSED', 'CANCELLED', 'REPLACED')"
        );
      } else {
        // 'all' active operational jobs
        whereClauses.push("sr.STATUS NOT IN ('CLOSED', 'CANCELLED', 'REPLACED')");
      }

      // Additional Filters
      if (filters.assignedEngineerId) {
        binds.filterEngineerId = filters.assignedEngineerId;
        whereClauses.push('sr.ASSIGNED_ENGINEER_ID = :filterEngineerId');
      }

      if (filters.productId) {
        binds.filterProductId = filters.productId;
        whereClauses.push('sr.PRODUCT_ID = :filterProductId');
      }

      if (filters.status) {
        binds.filterStatus = filters.status;
        whereClauses.push('sr.STATUS = :filterStatus');
      }

      if (filters.startDate) {
        binds.filterStartDate = new Date(filters.startDate);
        whereClauses.push('sr.REGISTERED_AT >= :filterStartDate');
      }

      if (filters.endDate) {
        const endD = new Date(filters.endDate);
        endD.setHours(23, 59, 59, 999);
        binds.filterEndDate = endD;
        whereClauses.push('sr.REGISTERED_AT <= :filterEndDate');
      }

      // Search term
      if (filters.q && filters.q.trim()) {
        const cleanQ = filters.q.trim();
        binds.searchUpper = `%${cleanQ.toUpperCase()}%`;
        binds.searchLike = `%${cleanQ.toLowerCase()}%`;
        const phone = normalizeIndianMobile(cleanQ);
        if (phone) {
          binds.searchPhone = phone;
          whereClauses.push(
            '(UPPER(sr.JOB_NUMBER) LIKE :searchUpper OR UPPER(sr.SERIAL_NUMBER) LIKE :searchUpper OR sr.CUSTOMER_PHONE = :searchPhone OR LOWER(c.FULL_NAME) LIKE :searchLike)'
          );
        } else {
          whereClauses.push(
            '(UPPER(sr.JOB_NUMBER) LIKE :searchUpper OR UPPER(sr.SERIAL_NUMBER) LIKE :searchUpper OR LOWER(c.FULL_NAME) LIKE :searchLike)'
          );
        }
      }

      const whereSql = whereClauses.join(' AND ');

      // Total count
      const countSql = `
        SELECT COUNT(*) AS TOTAL
        FROM SERVICE_REQUESTS sr
        JOIN CUSTOMERS c ON sr.CUSTOMER_ID = c.CUSTOMER_ID
        WHERE ${whereSql}
      `;
      const countRes = await conn.execute<any>(countSql, binds, { outFormat: oracledb.OUT_FORMAT_OBJECT });
      const total = Number(countRes.rows?.[0]?.TOTAL || 0);

      // Data query with ordering
      // Overdue / urgent SLA first, then appointment date or registration timestamp
      const dataSql = `
        ${BASE_SELECT_SQL}
        WHERE ${whereSql}
        ORDER BY 
          CASE WHEN sr.ACKNOWLEDGED_AT IS NULL AND SYSTIMESTAMP > sr.SLA_48H_EXPIRES_AT THEN 0 ELSE 1 END ASC,
          sr.SLA_48H_EXPIRES_AT ASC,
          sr.REGISTERED_AT DESC
        OFFSET :offset ROWS FETCH NEXT :limit ROWS ONLY
      `;

      binds.offset = offset;
      binds.limit = limit;

      const dataRes = await conn.execute<any>(dataSql, binds, { outFormat: oracledb.OUT_FORMAT_OBJECT });
      const items = (dataRes.rows || []).map(mapRowToServiceRequest);

      return {
        items,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      };
    } finally {
      await conn.close();
    }
  }

  /**
   * Authoritative real-time aggregation of operational metrics for the authenticated field technician.
   */
  async getEngineerKpis(engineerId: string): Promise<EngineerKpisRecord> {
    const conn = await getOracleConnection();
    try {
      const sql = `
        SELECT
          COUNT(CASE WHEN sr.STATUS NOT IN ('CLOSED', 'CANCELLED', 'REPLACED') THEN 1 END) AS MY_ACTIVE_JOBS,
          COUNT(CASE WHEN TRUNC(CAST(sr.APPOINTMENT_DATE AS DATE)) = TRUNC(SYSDATE) AND sr.STATUS NOT IN ('CLOSED', 'CANCELLED', 'REPLACED') THEN 1 END) AS TODAY_VISITS,
          COUNT(CASE WHEN sr.STATUS = 'APPOINTMENT_SCHEDULED' THEN 1 END) AS AWAITING_CHECKIN,
          COUNT(CASE WHEN sr.STATUS IN ('TECHNICIAN_CHECKED_IN', 'IN_PROGRESS_REPAIR') THEN 1 END) AS REPAIRS_IN_PROGRESS,
          COUNT(CASE WHEN sr.STATUS IN ('PENDING_SPARE_PART', 'PENDING_SPECIAL_PART_ESTIMATE', 'SPECIAL_PART_ESTIMATE_PROVIDED', 'PART_DISPATCHED_TO_ASF') THEN 1 END) AS WAITING_PARTS,
          COUNT(CASE WHEN sr.STATUS = 'CALL_CLOSURE_SUBMITTED' THEN 1 END) AS AWAITING_HAPPY_CODE
        FROM SERVICE_REQUESTS sr
        WHERE sr.ASSIGNED_ENGINEER_ID = :engineerId
      `;
      const result = await conn.execute<any>(sql, { engineerId }, { outFormat: oracledb.OUT_FORMAT_OBJECT });
      const row = result.rows?.[0] || {};
      return {
        myActiveJobs: Number(row.MY_ACTIVE_JOBS || 0),
        todayVisits: Number(row.TODAY_VISITS || 0),
        awaitingCheckIn: Number(row.AWAITING_CHECKIN || 0),
        repairsInProgress: Number(row.REPAIRS_IN_PROGRESS || 0),
        waitingParts: Number(row.WAITING_PARTS || 0),
        awaitingHappyCode: Number(row.AWAITING_HAPPY_CODE || 0),
      };
    } finally {
      await conn.close();
    }
  }

  /**
   * Counts currently active (non-terminal) service requests assigned to a field engineer.
   */
  async countActiveEngineerJobs(engineerId: string, conn?: oracledb.Connection): Promise<number> {
    const connection = conn || (await getOracleConnection());
    const shouldClose = !conn;
    try {
      const sql = `
        SELECT COUNT(*) AS TOTAL
        FROM SERVICE_REQUESTS
        WHERE ASSIGNED_ENGINEER_ID = :engineerId
          AND STATUS NOT IN ('CLOSED', 'CANCELLED', 'REPLACED')
      `;
      const result = await connection.execute<any>(sql, { engineerId }, { outFormat: oracledb.OUT_FORMAT_OBJECT });
      return Number(result.rows?.[0]?.TOTAL || 0);
    } finally {
      if (shouldClose) {
        await connection.close();
      }
    }
  }

  /**
   * Retrieves active assigned service requests for an engineer for reassignment review.
   */
  async findActiveJobsByEngineer(
    engineerId: string,
    conn?: oracledb.Connection
  ): Promise<ServiceRequestWithRelationsRecord[]> {
    const connection = conn || (await getOracleConnection());
    const shouldClose = !conn;
    try {
      const sql = `
        ${BASE_SELECT_SQL}
        WHERE sr.ASSIGNED_ENGINEER_ID = :engineerId
          AND sr.STATUS NOT IN ('CLOSED', 'CANCELLED', 'REPLACED')
        ORDER BY sr.APPOINTMENT_DATE ASC NULLS LAST, sr.CREATED_AT DESC
      `;
      const result = await connection.execute<any>(sql, { engineerId }, { outFormat: oracledb.OUT_FORMAT_OBJECT });
      return (result.rows || []).map(mapRowToServiceRequest);
    } finally {
      if (shouldClose) {
        await connection.close();
      }
    }
  }

  /**
   * Atomically reassigns all active non-terminal service requests from one engineer to another.
   * Creates an immutable REASSIGNMENT event for each affected complaint.
   */
  async reassignEngineerJobs(
    fromEngineerId: string,
    toEngineerId: string,
    actorUserId: string,
    actorUsername: string,
    conn: oracledb.Connection
  ): Promise<ReassignEngineerJobsResult> {
    // 1. Fetch affected active requests
    const activeJobs = await this.findActiveJobsByEngineer(fromEngineerId, conn);
    if (activeJobs.length === 0) {
      return { reassignedCount: 0, affectedRequestIds: [] };
    }

    const affectedRequestIds = activeJobs.map((j) => j.requestId);

    // 2. Bulk update SERVICE_REQUESTS
    const updateSql = `
      UPDATE SERVICE_REQUESTS
      SET 
        ASSIGNED_ENGINEER_ID = :toEngineerId,
        VERSION_NO = VERSION_NO + 1,
        UPDATED_AT = SYSTIMESTAMP
      WHERE ASSIGNED_ENGINEER_ID = :fromEngineerId
        AND STATUS NOT IN ('CLOSED', 'CANCELLED', 'REPLACED')
    `;
    await conn.execute(updateSql, { toEngineerId, fromEngineerId });

    // 3. Log audit event for each reassigned request
    for (const job of activeJobs) {
      const eventId = crypto.randomUUID();
      const eventSql = `
        INSERT INTO SERVICE_REQUEST_EVENTS (
          EVENT_ID, REQUEST_ID, FROM_STATE, TO_STATE, EVENT_TYPE,
          TRIGGERED_BY_USER_ID, TRIGGERED_BY_USERNAME, TRIGGERED_BY_ROLE,
          REMARKS, METADATA_JSON
        ) VALUES (
          :eventId, :requestId, :status, :status, 'TECHNICIAN_REASSIGNED',
          :actorUserId, :actorUsername, 'ADMIN',
          :remarks, :metadataJson
        )
      `;
      await conn.execute(eventSql, {
        eventId,
        requestId: job.requestId,
        status: job.status,
        actorUserId,
        actorUsername,
        remarks: `Technician reassigned from previous engineer (${fromEngineerId}) during engineer account deactivation`,
        metadataJson: JSON.stringify({
          fromEngineerId,
          toEngineerId,
          reason: 'ADMIN_DEACTIVATION_REASSIGNMENT',
        }),
      });
    }

    return {
      reassignedCount: activeJobs.length,
      affectedRequestIds,
    };
  }

  /**
   * Retrieves visits and jobs assigned to a specific field service engineer.
   * Supports tab-based filtering across operational workflow states, text search, and pagination.
   * Location-independent: field engineer sees all assigned jobs regardless of Service Center center.
   */
  async findEngineerJobs(
    engineerId: string,
    params: EngineerJobsParams
  ): Promise<PaginatedResult<ServiceRequestWithRelationsRecord>> {
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(100, Math.max(1, params.limit || 20));
    const offset = (page - 1) * limit;

    const conn = await getOracleConnection();
    try {
      const binds: Record<string, any> = { engineerId };
      const whereClauses: string[] = ['sr.ASSIGNED_ENGINEER_ID = :engineerId'];

      // Tab filtering
      if (params.tab === 'today') {
        whereClauses.push(
          "TRUNC(CAST(sr.APPOINTMENT_DATE AS DATE)) = TRUNC(SYSDATE) AND sr.STATUS NOT IN ('CLOSED', 'CANCELLED', 'REPLACED')"
        );
      } else if (params.tab === 'upcoming') {
        whereClauses.push(
          "TRUNC(CAST(sr.APPOINTMENT_DATE AS DATE)) > TRUNC(SYSDATE) AND sr.STATUS NOT IN ('CLOSED', 'CANCELLED', 'REPLACED')"
        );
      } else if (params.tab === 'in_progress') {
        whereClauses.push("sr.STATUS IN ('TECHNICIAN_CHECKED_IN', 'IN_PROGRESS_REPAIR')");
      } else if (params.tab === 'waiting_parts') {
        whereClauses.push(
          "sr.STATUS IN ('PENDING_SPARE_PART', 'PENDING_SPECIAL_PART_ESTIMATE', 'SPECIAL_PART_ESTIMATE_PROVIDED', 'PART_DISPATCHED_TO_ASF')"
        );
      } else if (params.tab === 'awaiting_closure') {
        whereClauses.push("sr.STATUS = 'CALL_CLOSURE_SUBMITTED'");
      } else if (params.tab === 'completed') {
        whereClauses.push("sr.STATUS IN ('CLOSED', 'REPLACED')");
      } else if (params.tab === 'all') {
        whereClauses.push("sr.STATUS NOT IN ('CLOSED', 'CANCELLED', 'REPLACED')");
      } else if (params.status) {
        binds.status = params.status;
        whereClauses.push('sr.STATUS = :status');
      } else {
        // Default: all active jobs
        whereClauses.push("sr.STATUS NOT IN ('CLOSED', 'CANCELLED', 'REPLACED')");
      }

      // Search term
      if (params.q && params.q.trim()) {
        binds.searchPattern = `%${params.q.trim().toLowerCase()}%`;
        whereClauses.push(`(
          LOWER(sr.JOB_NUMBER) LIKE :searchPattern OR
          LOWER(sr.SERIAL_NUMBER) LIKE :searchPattern OR
          LOWER(c.FULL_NAME) LIKE :searchPattern OR
          LOWER(c.PRIMARY_MOBILE) LIKE :searchPattern OR
          LOWER(sr.CUSTOMER_ADDRESS) LIKE :searchPattern OR
          LOWER(b.BRAND_NAME) LIKE :searchPattern OR
          LOWER(m.MODEL_NAME) LIKE :searchPattern
        )`);
      }

      const whereSql = whereClauses.join(' AND ');

      const countSql = `
        SELECT COUNT(*) AS TOTAL
        FROM SERVICE_REQUESTS sr
        LEFT JOIN CUSTOMERS c ON sr.CUSTOMER_ID = c.CUSTOMER_ID
        LEFT JOIN BRANDS b ON sr.BRAND_ID = b.BRAND_ID
        LEFT JOIN MODELS m ON sr.MODEL_ID = m.MODEL_ID
        WHERE ${whereSql}
      `;
      const countRes = await conn.execute<any>(countSql, binds, { outFormat: oracledb.OUT_FORMAT_OBJECT });
      const total = Number(countRes.rows?.[0]?.TOTAL || 0);

      const orderByClause =
        params.tab === 'completed'
          ? 'sr.CLOSED_AT DESC NULLS LAST, sr.UPDATED_AT DESC'
          : 'sr.APPOINTMENT_DATE ASC NULLS LAST, sr.REGISTERED_AT DESC';

      const dataSql = `
        ${BASE_SELECT_SQL}
        WHERE ${whereSql}
        ORDER BY ${orderByClause}
        OFFSET :offset ROWS FETCH NEXT :limit ROWS ONLY
      `;

      binds.offset = offset;
      binds.limit = limit;

      const dataRes = await conn.execute<any>(dataSql, binds, { outFormat: oracledb.OUT_FORMAT_OBJECT });
      const items = (dataRes.rows || []).map(mapRowToServiceRequest);

      return {
        items,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      };
    } finally {
      await conn.close();
    }
  }
}

export const serviceRequestRepository = new ServiceRequestRepository();
