-- ==============================================================================
-- Migration: V034__catalog_masters_to_super_admin.sql
-- Description: Catalog master data management moves to the provider SUPER_ADMIN.
--   - SUPER_ADMIN gains masters:read, masters:manage and masters:import
--     (brands, products, models, parts, HSN, geography/locations/pincodes, bulk import).
--   - Client ADMIN loses masters:manage and masters:import but KEEPS masters:read, which the
--     operational dashboards use for lookups and selectors.
-- Forward-only; idempotent.
-- ==============================================================================

MERGE INTO ROLE_PERMISSIONS rp
USING (
    SELECT r.ROLE_ID, p.PERMISSION_ID
    FROM ROLES r
    CROSS JOIN PERMISSIONS p
    WHERE r.CODE = 'SUPER_ADMIN'
      AND p.CODE IN ('masters:read', 'masters:manage', 'masters:import')
) s ON (rp.ROLE_ID = s.ROLE_ID AND rp.PERMISSION_ID = s.PERMISSION_ID)
WHEN NOT MATCHED THEN
    INSERT (ROLE_ID, PERMISSION_ID, ASSIGNED_AT)
    VALUES (s.ROLE_ID, s.PERMISSION_ID, SYSTIMESTAMP);

DELETE FROM ROLE_PERMISSIONS
WHERE ROLE_ID = (SELECT ROLE_ID FROM ROLES WHERE CODE = 'ADMIN')
  AND PERMISSION_ID IN (SELECT PERMISSION_ID FROM PERMISSIONS WHERE CODE IN ('masters:manage', 'masters:import'));

COMMIT;
