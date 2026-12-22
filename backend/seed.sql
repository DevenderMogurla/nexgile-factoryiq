-- ============================================================================
-- Nexgile FactoryIQ Manufacturing Excellence Portal - Realistic Demo Seed Data
-- All demo users share password: Demo@123 (PBKDF2-SHA256 salted hashes)
-- Dates use relative SQLite date('now', ...) so alerts & KPIs stay current.
-- ============================================================================

PRAGMA foreign_keys = ON;

-- 1. Customers
INSERT INTO customers (id, code, name, industry, region, tier, primary_contact, contact_email) VALUES
(1, 'AERO-01', 'Helios Aerospace Systems',    'Aerospace & Defense',   'North America', 'Strategic',  'Elena Vance',     'elena.vance@helios-aero.example'),
(2, 'VOLT-02', 'NordicVolt Mobility GmbH',    'EV & Automotive',       'EMEA',          'Strategic',  'Lukas Weber',     'l.weber@nordicvolt.example'),
(3, 'MEDX-03', 'Vanguard MedTech Corp',       'Medical Devices',       'North America', 'Enterprise', 'Dr. Priya Nair',  'p.nair@vanguardmed.example');

-- 2. Users (password for all accounts: Demo@123)
INSERT INTO users (id, email, full_name, password_hash, role, customer_id, site, is_active) VALUES
(1, 'admin@demo.com',     'Marcus Chen',       'pbkdf2_sha256$260000$61646d696e3a73616c743a66697132303236$c46bab31ce40c280d6bf7340ae5aa078738e55bc285e1cde9bc474b34cbe77af', 'admin',    NULL, 'Austin TX',     1),
(2, 'customer1@demo.com', 'Elena Vance',       'pbkdf2_sha256$260000$637573746f6d6572313a73616c743a66697132303236$4e8df4fd81f4de7a7b1b797ce7c24d3d71f794e4cd13c120d8861efa94308fcf', 'customer', 1,    NULL,            1),
(3, 'customer2@demo.com', 'Lukas Weber',       'pbkdf2_sha256$260000$637573746f6d6572323a73616c743a66697132303236$82eb7675ee18ded35f73008b7d46810495d767848bd99cf15fe07e39aa6e5015', 'customer', 2,    NULL,            1),
(4, 'quality@demo.com',   'Ananya Krishnan',   'pbkdf2_sha256$260000$7175616c6974793a73616c743a66697132303236$6b41a546a0891982593e8fb7fa0828203e55fbcc1eee78bddb9cdbc73ea9c16b', 'quality',  NULL, 'Chennai IN',    1),
(5, 'planner@demo.com',   'Sofia Martinez',    'pbkdf2_sha256$260000$706c616e6e65723a73616c743a66697132303236$0f94bc1aae7473ccc8bb03a09bf8e3eeaa67cef72012169ee9f513c1911dc318', 'planner',  NULL, 'Guadalajara MX',1),
(6, 'service@demo.com',   'Jonas Lindqvist',   'pbkdf2_sha256$260000$736572766963653a73616c743a66697132303236$9cfc55e5c958fa88523911ac05b43bae783c2daf8fa8eff515825caf4fcd8642', 'service',  NULL, 'Munich DE',     1);

-- 3. Programs
INSERT INTO programs (id, code, customer_id, name, description, site, status, start_date, target_end_date) VALUES
(1, 'PRG-HEL-AV',  1, 'Avionics NextGen Flight Controls',  'Next-generation redundant flight-control electronics and actuator enclosures.', 'Austin TX',      'Active', date('now', '-180 days'), date('now', '+210 days')),
(2, 'PRG-NV-BMS',  2, '800V EV Battery Management Suite',  'High-voltage BMS boards, thermal cold-plates, and HV harness assemblies.',    'Munich DE',      'Active', date('now', '-150 days'), date('now', '+160 days')),
(3, 'PRG-NV-INV',  2, 'SiC Traction Inverter Platform',    'Silicon-carbide 350kW inverter housings and power stage integration.',        'Guadalajara MX', 'Active', date('now', '-110 days'), date('now', '+180 days')),
(4, 'PRG-VM-IMG',  3, 'Portable Ultrasound Imaging Core',  'FDA Class II transducer modules and low-noise acquisition PCBs.',             'Chennai IN',     'Active', date('now', '-140 days'), date('now', '+120 days'));

-- 4. Projects (Triggers will automatically record INSERT entries in audit_log!)
INSERT INTO projects (id, code, program_id, customer_id, name, description, site, status, health, owner_name, budget_usd, actual_cost_usd, planned_start, planned_end, actual_start, actual_end, completion_pct, yield_pct) VALUES
(1, 'PRJ-1001', 1, 1, 'Flight Control PCB Rev C',          'Sixteen-layer rigid-flex avionics controller board with conformal coating.',        'Austin TX',      'Active',    'Green', 'Marcus Chen',     1450000, 1180000, date('now', '-150 days'), date('now', '+60 days'),  date('now', '-148 days'), NULL,                   82.0, 98.4),
(2, 'PRJ-1002', 1, 1, 'Titanium Actuator Housing',         '5-axis CNC machined titanium actuator enclosure with hard-anodized bores.',        'Austin TX',      'Active',    'Amber', 'Derek Patel',      980000,  890000, date('now', '-120 days'), date('now', '+25 days'),  date('now', '-115 days'), NULL,                   68.0, 94.7),
(3, 'PRJ-1003', 1, 1, 'Redundant Power Distribution Unit', 'Dual-bus 28V aviation PDU with automated HIL burn-in testing.',                    'Chennai IN',     'Completed', 'Green', 'Ananya Krishnan',  620000,  595000, date('now', '-210 days'), date('now', '-20 days'),  date('now', '-210 days'), date('now', '-23 days'),100.0, 99.1),
(4, 'PRJ-2001', 2, 2, 'BMS Master Controller v4',          'ASIL-D battery management ECU with isolated CAN-FD and cell-balancing array.',     'Munich DE',      'Active',    'Green', 'Jonas Lindqvist', 1200000,  940000, date('now', '-130 days'), date('now', '+45 days'),  date('now', '-128 days'), NULL,                   76.5, 97.6),
(5, 'PRJ-2002', 2, 2, 'Liquid Cooling Cold-Plate Ramp',    'Friction-stir welded aluminum cooling plates for 100kWh battery packs.',           'Munich DE',      'Active',    'Red',   'Sofia Martinez',  1650000, 1790000, date('now', '-140 days'), date('now', '+10 days'),  date('now', '-135 days'), NULL,                   54.0, 89.8),
(6, 'PRJ-3001', 3, 2, 'SiC Inverter Power Module',         'Sintered silver die-attach power module line qualification and pilot build.',      'Guadalajara MX', 'Active',    'Amber', 'Sofia Martinez',  1380000, 1020000, date('now', '-90 days'),  date('now', '+95 days'),  date('now', '-88 days'),  NULL,                   61.0, 95.2),
(7, 'PRJ-4001', 4, 3, 'Ultrasound Transducer Array',       'High-density piezoelectric transducer array assembly in ISO-7 cleanroom.',         'Chennai IN',     'Active',    'Green', 'Ananya Krishnan', 1120000,  810000, date('now', '-100 days'), date('now', '+75 days'),  date('now', '-100 days'), NULL,                   72.0, 98.2),
(8, 'PRJ-4002', 4, 3, 'Imaging Signal Acquisition Crate',  'Low-noise FPGA front-end chassis with EMC shielding validation.',                  'Guadalajara MX', 'Planning',  'Green', 'Derek Patel',      740000,  125000, date('now', '+5 days'),   date('now', '+150 days'), NULL,                     NULL,                   15.0, 99.0);

-- 5. Milestones (Includes delayed milestones for notifications & health rollup)
INSERT INTO milestones (project_id, name, phase, owner_name, status, planned_date, actual_date, completion_pct, notes) VALUES
(1, 'EVT Prototype Build',             'EVT',      'Marcus Chen',     'Completed',   date('now', '-110 days'), date('now', '-112 days'), 100.0, 'All 24 EVT boards passed bench power-on.'),
(1, 'DVT Environmental Stress Test',   'DVT',      'Marcus Chen',     'Completed',   date('now', '-45 days'),  date('now', '-44 days'),  100.0, 'Passed thermal cycling (-55C to +85C) and vibe.'),
(1, 'PVT Pilot Run (100 units)',       'PVT',      'Elena Vance',     'In Progress', date('now', '+18 days'),  NULL,                     65.0, 'SMT line 2 running batch B.'),
(1, 'FAA DO-254 Handover Package',     'Handover', 'Ananya Krishnan', 'Pending',     date('now', '+55 days'),  NULL,                      0.0, 'Awaiting final PVT test report.'),

(2, 'CNC Fixture Qualification',       'EVT',      'Derek Patel',     'Completed',   date('now', '-80 days'),  date('now', '-78 days'),  100.0, 'Zero-point pallet fixtures signed off.'),
(2, 'CMM First Article Inspection',    'PPAP',     'Ananya Krishnan', 'Delayed',     date('now', '-12 days'),  NULL,                     70.0, 'Bore concentricity drift on spindle #4; re-machining lot.'),
(2, 'Anodize Bath Supplier PPAP',      'Ramp',     'Derek Patel',     'In Progress', date('now', '+16 days'),  NULL,                     45.0, 'Waiting for coating thickness coupon approval.'),

(3, 'HIL Automated Test Release',      'PVT',      'Ananya Krishnan', 'Completed',   date('now', '-55 days'),  date('now', '-57 days'),  100.0, 'Test cycle time cut by 22%.'),
(3, 'Customer Final Acceptance',       'Handover', 'Elena Vance',     'Completed',   date('now', '-22 days'),  date('now', '-23 days'),  100.0, 'Signed off with zero open punch-list items.'),

(4, 'ASIL-D Safety Audit Sign-off',    'DVT',      'Jonas Lindqvist', 'Completed',   date('now', '-30 days'),  date('now', '-29 days'),  100.0, 'TUV assessor cleared all hardware metrics.'),
(4, 'PPAP Level 3 Submission',         'PPAP',     'Jonas Lindqvist', 'In Progress', date('now', '+20 days'),  NULL,                     80.0, 'Dimensional layout and Cpk report uploaded.'),

(5, 'Friction-Stir Weld Qualification','DVT',      'Sofia Martinez',  'Delayed',     date('now', '-19 days'),  NULL,                     60.0, 'Porosity detected in corner weld seam; DOE underway.'),
(5, 'Helium Leak Test 100% Gate',      'PVT',      'Ananya Krishnan', 'Delayed',     date('now', '-6 days'),   NULL,                     30.0, 'Blocked by weld seam rework and tooling recalibration.'),
(5, 'SOP Ramp Readiness Review',       'Ramp',     'Lukas Weber',     'Pending',     date('now', '+14 days'),  NULL,                      0.0, 'Pending leak-test yield recovery above 96%.'),

(6, 'Sinter Press Cycle Validation',   'EVT',      'Sofia Martinez',  'Completed',   date('now', '-35 days'),  date('now', '-34 days'),  100.0, 'Shear strength exceeded spec by 18%.'),
(6, 'Power Cycling Reliability Test',  'DVT',      'Jonas Lindqvist', 'Delayed',     date('now', '-4 days'),   NULL,                     55.0, 'Chiller valve replacement delayed chamber slot.'),

(7, 'Cleanroom Line IQ/OQ/PQ',         'PVT',      'Ananya Krishnan', 'Completed',   date('now', '-25 days'),  date('now', '-24 days'),  100.0, 'ISO-7 particle counts well below limit.'),
(7, 'Biocompatibility Final Report',   'PPAP',     'Ananya Krishnan', 'In Progress', date('now', '+28 days'),  NULL,                     75.0, 'External lab cytotoxicity draft received.'),

(8, 'Design Freeze & BOM Release',     'NPI',      'Derek Patel',     'Pending',     date('now', '+25 days'),  NULL,                     20.0, 'EMC shield vendor quote under review.');

-- 6. Work Orders
INSERT INTO work_orders (wo_number, project_id, customer_id, part_number, part_name, site, production_line, status, planned_qty, completed_qty, scrap_qty, yield_pct, planned_start, planned_end, actual_start, actual_end) VALUES
('WO-26-401', 1, 1, 'FC-PCB-310C',  'Flight Control Mainboard Rev C',   'Austin TX',      'SMT-Line-02', 'In Progress', 250, 195,  3, 98.5, date('now', '-28 days'), date('now', '+10 days'), date('now', '-27 days'), NULL),
('WO-26-402', 1, 1, 'FC-FLX-312',   'Rigid-Flex Interconnect Harness',  'Austin TX',      'FA-Cell-01',  'Completed',   250, 246,  4, 98.4, date('now', '-50 days'), date('now', '-18 days'), date('now', '-49 days'), date('now', '-19 days')),
('WO-26-403', 2, 1, 'TI-HSG-884',   'Titanium Actuator Housing',        'Austin TX',      'CNC-5AX-04',  'In Progress', 120,  86,  5, 94.5, date('now', '-30 days'), date('now', '+12 days'), date('now', '-28 days'), NULL),
('WO-26-404', 3, 1, 'PDU-28V-01',   'Dual-Bus Power Distribution Unit', 'Chennai IN',     'BoxBuild-03', 'Completed',   180, 178,  2, 98.9, date('now', '-90 days'), date('now', '-35 days'), date('now', '-90 days'), date('now', '-37 days')),
('WO-26-405', 4, 2, 'BMS-ECU-400',  'BMS Master Controller v4',         'Munich DE',      'SMT-Line-01', 'In Progress', 500, 390,  9, 97.7, date('now', '-22 days'), date('now', '+16 days'), date('now', '-22 days'), NULL),
('WO-26-406', 4, 2, 'BMS-SHN-402',  'HV Current Shunt Assembly',        'Munich DE',      'Test-Cell-02','Released',    500,   0,  0, 100.0,date('now', '+2 days'),  date('now', '+24 days'), NULL,                    NULL),
('WO-26-407', 5, 2, 'CP-ALU-100K',  'Liquid Cooling Cold-Plate 100kWh', 'Munich DE',      'FSW-Line-01', 'On Hold',     400, 215, 26, 89.2, date('now', '-36 days'), date('now', '+2 days'),  date('now', '-34 days'), NULL),
('WO-26-408', 6, 2, 'SIC-MOD-350',  'SiC 350kW Power Stage Module',     'Guadalajara MX', 'PowerMod-01', 'In Progress', 300, 182,  9, 95.3, date('now', '-18 days'), date('now', '+28 days'), date('now', '-17 days'), NULL),
('WO-26-409', 7, 3, 'US-TRD-64X',   '64-Element Transducer Array',      'Chennai IN',     'CleanRm-01',  'In Progress', 160, 128,  2, 98.5, date('now', '-20 days'), date('now', '+20 days'), date('now', '-20 days'), NULL),
('WO-26-410', 8, 3, 'IMG-CRT-01',   'Signal Acquisition Chassis',       'Guadalajara MX', 'BoxBuild-01', 'Planned',      80,   0,  0, 100.0,date('now', '+12 days'), date('now', '+60 days'), NULL,                    NULL);

-- 7. Shipments (Includes Delivered on-time, Delivered late, In Transit, and Delayed)
INSERT INTO shipments (tracking_number, project_id, customer_id, carrier, origin_site, destination, status, qty, planned_ship_date, actual_ship_date, planned_delivery_date, actual_delivery_date, notes) VALUES
('SHP-90101', 1, 1, 'FedEx Custom Critical', 'Austin TX',      'Seattle WA',    'Delivered',  120, date('now', '-40 days'), date('now', '-40 days'), date('now', '-36 days'), date('now', '-37 days'), 'EVT flight control lot delivered early.'),
('SHP-90102', 1, 1, 'UPS Supply Chain',      'Austin TX',      'Seattle WA',    'In Transit',  75, date('now', '-3 days'),  date('now', '-3 days'),  date('now', '+4 days'),  NULL,                    'ESD-protected air cargo container.'),
('SHP-90103', 2, 1, 'DHL Global Freight',    'Austin TX',      'Tucson AZ',     'Delayed',     40, date('now', '-11 days'), date('now', '-9 days'),  date('now', '-5 days'),  NULL,                    'Held pending secondary CMM dimensional release.'),
('SHP-90104', 3, 1, 'DHL Express',           'Chennai IN',     'Seattle WA',    'Delivered',  178, date('now', '-34 days'), date('now', '-34 days'), date('now', '-26 days'), date('now', '-27 days'), 'Complete PDU batch cleared on time.'),
('SHP-90105', 4, 2, 'DB Schenker',           'Munich DE',      'Stuttgart DE',  'Delivered',  200, date('now', '-28 days'), date('now', '-28 days'), date('now', '-25 days'), date('now', '-25 days'), 'Pilot BMS batch delivered per schedule.'),
('SHP-90106', 4, 2, 'Kuehne+Nagel',          'Munich DE',      'Gothenburg SE', 'In Transit', 150, date('now', '-4 days'),  date('now', '-4 days'),  date('now', '+3 days'),  NULL,                    'En route via road freight.'),
('SHP-90107', 5, 2, 'DB Schenker',           'Munich DE',      'Gothenburg SE', 'Delayed',     90, date('now', '-14 days'), date('now', '-11 days'), date('now', '-7 days'),  NULL,                    'Partial shipment quarantined for helium leak retest.'),
('SHP-90108', 6, 2, 'UPS Air Cargo',         'Guadalajara MX', 'Munich DE',     'Customs',     60, date('now', '-9 days'),  date('now', '-9 days'),  date('now', '+2 days'),  NULL,                    'Awaiting EU HS code clearance at Frankfurt hub.'),
('SHP-90109', 7, 3, 'FedEx Healthcare',      'Chennai IN',     'Boston MA',     'Delivered',   80, date('now', '-19 days'), date('now', '-17 days'), date('now', '-12 days'), date('now', '-10 days'), 'Delivered 2 days late due to typhoon air delay.'),
('SHP-90110', 7, 3, 'DHL Medical Express',   'Chennai IN',     'Boston MA',     'Preparing',   48, date('now', '+3 days'),  NULL,                    date('now', '+10 days'), NULL,                    'Temperature logger packing in progress.');

-- 8. Inventory Items (Several below reorder_point & safety_stock for v_low_stock)
INSERT INTO inventory_items (sku, part_name, category, site, warehouse_bin, unit, on_hand_qty, reorder_point, safety_stock, unit_cost_usd, supplier_name, lead_time_days) VALUES
('MAT-TI64-BAR',   'Ti-6Al-4V Forged Billet 120mm',     'Raw Material',   'Austin TX',      'A1-R04', 'EA',   18,   40,  20, 485.00, 'Timet Aerospace',         35),
('ELC-FPGA-Z702',  'Rad-Tolerant FPGA SoC Z7020',       'Semiconductor',  'Austin TX',      'ESD-12', 'EA',  140,  100,  50, 212.50, 'Xilinx / AMD Direct',     42),
('ELC-CON-M38999', 'MIL-DTL-38999 Circular Connector',  'Interconnect',   'Austin TX',      'B3-C07', 'EA',   62,  120,  60,  38.40, 'Amphenol Aerospace',      28),
('ELC-SIC-1200V',  'SiC MOSFET Bare Die 1200V 100A',    'Semiconductor',  'Guadalajara MX', 'ESD-03', 'EA',   95,  250, 120,  74.00, 'Wolfspeed GmbH',          56),
('MAT-AL6061-PLT', 'Al-6061-T6 Cold-Plate Blank',       'Raw Material',   'Munich DE',      'M2-P11', 'EA',  320,  200, 100,  46.80, 'Hydro Extrusions EU',     18),
('CHM-AG-SINTER',  'Nano-Silver Sintering Paste 250g',  'Consumable',     'Guadalajara MX', 'CLD-01', 'JAR',   6,   15,   8, 690.00, 'Heraeus Electronics',     21),
('ELC-BMS-AFE',    '16-Channel Isolated BMS AFE IC',    'Semiconductor',  'Munich DE',      'ESD-08', 'EA',  540,  300, 150,  18.75, 'Texas Instruments',       30),
('MED-PIEZO-64',   'PZT-5H Piezoelectric Wafer',        'Sensor',         'Chennai IN',     'CR-S02', 'EA',   24,   60,  30, 155.00, 'CTS Ceramics',            45),
('PKG-ESD-TOTE',   'Conductive Shipping Tote 600x400',  'Packaging',      'Chennai IN',     'WH-E05', 'EA',  410,  150,  75,  22.00, 'Uline Industrial',         7),
('FAS-TI-M6',      'Titanium Socket Cap Bolt M6x25',    'Fastener',       'Austin TX',      'C1-B22', 'EA', 2800, 1000, 500,   1.85, 'SPS Technologies',        14);

-- 9. NCR / CAPA (Triggers will record INSERTs into audit_log!)
INSERT INTO ncr_capa (ncr_number, project_id, customer_id, work_order_id, title, description, site, severity, status, root_cause, containment_action, corrective_action, owner_name, due_date, closed_date) VALUES
('NCR-26-011', 5, 2, 7, 'Cold-plate FSW corner seam porosity',
 'Helium leak rate exceeded 1e-5 mbar*l/s on 26 units of batch CP-ALU-100K at corner transition weld.',
 'Munich DE', 'Critical', 'Root Cause Analysis',
 'Tool plunge depth drift after 180 weld cycles due to worn backing anvil.',
 '100% line stop placed on FSW-Line-01; quarantined 215 suspect plates.',
 'Replace backing anvil, install automated laser seam tracker and shorten PM interval to 120 cycles.',
 'Ananya Krishnan', date('now', '+5 days'), NULL),

('NCR-26-012', 2, 1, 3, 'Actuator bore concentricity out of tolerance',
 'Five titanium housings measured 0.032mm TIR vs 0.020mm drawing callout during CMM inspection.',
 'Austin TX', 'High', 'Containment',
 'Thermal growth on CNC-5AX-04 spindle bearings during extended roughing pass.',
 'Segregated lot #TI-884-B and re-inspected previous 30 shipped units.',
 'Add mid-cycle probing compensation and schedule spindle bearing replacement.',
 'Derek Patel', date('now', '+9 days'), NULL),

('NCR-26-013', 6, 2, 8, 'Silver sinter void ratio > 3% on X-ray',
 'AXI inspection flagged 9 modules with void area between 3.2% and 4.4% (limit 3.0%).',
 'Guadalajara MX', 'Medium', 'Open',
 NULL,
 'Placed affected carrier trays on MRB hold; awaiting cross-section analysis.',
 NULL,
 'Sofia Martinez', date('now', '+14 days'), NULL),

('NCR-26-014', 1, 1, 1, 'Conformal coating meniscus near connector pins',
 'Visual AOI caught minor acrylic coating wicking on 3 flight-control boards.',
 'Austin TX', 'Low', 'CAPA Implemented',
 'Selective spray nozzle pressure set 0.4 bar above SOP spec.',
 'Manually stripped and re-masked 3 boards; passed re-inspection.',
 'Installed digital inline pressure regulator with PLC alarm lock.',
 'Marcus Chen', date('now', '+3 days'), NULL),

('NCR-26-015', 4, 2, 5, 'CAN-FD termination resistor polarity misload',
 'Reels loaded during changeover caused 4% first-pass yield dip before AOI halt.',
 'Munich DE', 'Medium', 'Closed',
 'Barcode feeder check bypassed during overnight line changeover.',
 '100% reworked affected panel batch and verified continuity.',
 'Re-enabled mandatory dual-scan Poka-Yoke interlock on feeder load.',
 'Jonas Lindqvist', date('now', '-10 days'), date('now', '-12 days'));

-- 10. Certifications (Includes expiring within 30 days, valid, and 1 expired for realism)
INSERT INTO certifications (cert_number, name, standard, site, issuing_body, customer_id, scope, status, issue_date, expiry_date, last_audit_date) VALUES
('CERT-AS9100-AUS', 'AS9100D Aerospace QMS',             'AS9100D',        'Austin TX',      'BSI Group',        1,    'Precision avionics PCBA & CNC flight hardware',      'Active',        date('now', '-345 days'), date('now', '+20 days'),  date('now', '-180 days')),
('CERT-IATF-MUN',   'IATF 16949 Automotive QMS',         'IATF 16949:2016','Munich DE',      'TUV Rheinland',    2,    'EV BMS controllers & thermal management assemblies', 'Expiring Soon', date('now', '-354 days'), date('now', '+11 days'),  date('now', '-90 days')),
('CERT-ISO13485-CH','ISO 13485 Medical Device QMS',      'ISO 13485:2016', 'Chennai IN',     'DNV GL',           3,    'Class II ultrasound transducers & box builds',       'Active',        date('now', '-290 days'), date('now', '+75 days'),  date('now', '-60 days')),
('CERT-ISO9001-GDL','ISO 9001:2015 General QMS',         'ISO 9001:2015',  'Guadalajara MX', 'SGS Mexico',       NULL, 'Power electronics & industrial chassis assembly',    'Expiring Soon', date('now', '-338 days'), date('now', '+27 days'),  date('now', '-120 days')),
('CERT-NADCAP-AUS', 'Nadcap Non-Destructive Testing',    'AC7114',         'Austin TX',      'PRI Nadcap',       1,    'Fluorescent penetrant & X-ray inspection services',  'Active',        date('now', '-180 days'), date('now', '+185 days'), date('now', '-180 days')),
('CERT-ISO14001-CH','ISO 14001 Environmental Mgmt',      'ISO 14001:2015', 'Chennai IN',     'TUV SUD',          NULL, 'Site-wide environmental compliance & waste control', 'Expired',       date('now', '-375 days'), date('now', '-10 days'),  date('now', '-200 days')),
('CERT-ISO27001-GL','ISO 27001 Information Security',    'ISO 27001:2022', 'Munich DE',      'BSI Group',        NULL, 'Customer IP, CAD vaults & manufacturing OT systems', 'Active',        date('now', '-120 days'), date('now', '+245 days'), date('now', '-120 days'));

-- 11. RMA Cases (Triggers will record INSERTs into audit_log!)
INSERT INTO rma_cases (rma_number, project_id, customer_id, serial_number, part_number, product_name, reason_code, severity, status, warranty_flag, qty, description, resolution, site, opened_date, closed_date) VALUES
('RMA-26-201', 1, 1, 'SN-FC-260188', 'FC-PCB-310C', 'Flight Control Mainboard Rev C',   'CALIBRATION',       'Medium',   'In Repair', 1, 1, 'Accelerometer zero-offset drifted 0.14g after flight vibration rig test.', 'Re-calibrated IMU sensor; undergoing 24h soak test.', 'Austin TX',      date('now', '-12 days'), NULL),
('RMA-26-202', 3, 1, 'SN-PDU-25091', 'PDU-28V-01',  'Dual-Bus Power Distribution Unit', 'DAMAGE_IN_TRANSIT', 'Low',      'Closed',    0, 1, 'Outer latch bent during customer depot unloading.',                       'Replaced aluminum latch bracket and returned.',       'Chennai IN',     date('now', '-29 days'), date('now', '-15 days')),
('RMA-26-203', 4, 2, 'SN-BMS-40112', 'BMS-ECU-400', 'BMS Master Controller v4',         'SOFTWARE',          'High',     'Approved',  1, 2, 'Intermittent CAN-FD CRC error at -30C cold soak startup.',                NULL,                                                  'Munich DE',      date('now', '-6 days'),  NULL),
('RMA-26-204', 5, 2, 'SN-CP-0944',   'CP-ALU-100K', 'Liquid Cooling Cold-Plate 100kWh', 'DEFECT',            'Critical', 'Received',  1, 3, 'Seepage observed at manifold corner seam during pack pressure test.',     'Linked to NCR-26-011 root cause investigation.',      'Munich DE',      date('now', '-4 days'),  NULL),
('RMA-26-205', 7, 3, 'SN-US-7705',   'US-TRD-64X',  '64-Element Transducer Array',      'DOA',               'High',     'Requested', 1, 1, 'Two outer elements returned zero echo amplitude out of box.',             NULL,                                                  'Chennai IN',     date('now', '-2 days'),  NULL);

-- 12. Documents (Metadata records only)
INSERT INTO documents (project_id, customer_id, doc_number, title, doc_type, version, uploaded_by, file_name, file_size_kb) VALUES
(1, 1, 'DOC-1001-01', 'Flight Control Schematic & Stackup',      'Specification', '3.2', 'Marcus Chen',     'FC-PCB-310C_Spec_v3.2.pdf',         4120),
(1, 1, 'DOC-1001-02', 'DVT Thermal & Vibration Test Report',     'Test Report',   '1.0', 'Ananya Krishnan', 'FC-PCB-310C_DVT_Report.pdf',        8430),
(2, 1, 'DOC-1002-01', 'Titanium Actuator Housing 2D/3D Drawing', 'CAD Drawing',   '2.4', 'Derek Patel',     'TI-HSG-884_Rev2.4.step',           14200),
(2, 1, 'DOC-1002-02', 'CMM Inspection Lot B Summary',            'Inspection',    '1.1', 'Ananya Krishnan', 'TI-HSG-884_CMM_LotB.pdf',           2150),
(3, 1, 'DOC-1003-01', 'PDU Final Acceptance Certificate',        'Contract',      '1.0', 'Elena Vance',     'PDU-28V-01_FAC_Signed.pdf',          980),
(4, 2, 'DOC-2001-01', 'BMS v4 PPAP Level 3 Submission',          'PPAP',          '2.0', 'Jonas Lindqvist', 'BMS-ECU-400_PPAP_L3.pdf',           9650),
(5, 2, 'DOC-2002-01', 'FSW Weld Parameter DOE Matrix',           'Test Report',   '0.9', 'Sofia Martinez',  'CP-ALU-100K_FSW_DOE.xlsx',          1840),
(6, 2, 'DOC-3001-01', 'SiC Sintering Work Instructions',         'Manual',        '1.3', 'Sofia Martinez',  'SIC-MOD-350_WI_v1.3.pdf',           3120),
(7, 3, 'DOC-4001-01', 'ISO-7 Cleanroom PQ Validation Report',    'Inspection',    '1.0', 'Ananya Krishnan', 'US-TRD-64X_Cleanroom_PQ.pdf',       5280);

-- 13. Comments
INSERT INTO comments (project_id, user_id, author_name, author_role, body, created_at) VALUES
(1, 2, 'Elena Vance',     'customer', 'Great progress on DVT closure. Please confirm PVT lot #2 delivery window ahead of flight readiness review.', datetime('now', '-5 days')),
(1, 1, 'Marcus Chen',     'admin',    'PVT lot #2 is tracking on schedule; shipment SHP-90102 is already in transit and remaining 75 units finish next week.', datetime('now', '-4 days')),
(2, 4, 'Ananya Krishnan', 'quality',  'Opened NCR-26-012 after CMM drift on spindle #4. Re-qualification run scheduled for Friday.', datetime('now', '-3 days')),
(4, 3, 'Lukas Weber',     'customer', 'Thanks for submitting the ASIL-D safety audit evidence early. Reviewing PPAP Level 3 package now.', datetime('now', '-2 days')),
(5, 5, 'Sofia Martinez',  'planner',  'Cold-plate line FSW-Line-01 paused pending anvil replacement. Coordinating expedited freight once helium leak test clears.', datetime('now', '-1 days')),
(5, 3, 'Lukas Weber',     'customer', 'Please prioritize recovery plan for SHP-90107 — pack assembly in Gothenburg needs those 90 plates next week.', datetime('now', '-10 hours'));

-- 14. Seed baseline system welcome notification (dynamic alerts are also synced by SQL from milestones, certs, shipments)
INSERT INTO notifications (user_id, customer_id, target_role, notif_type, severity, title, message, entity_type, entity_id, is_read, dedup_key) VALUES
(NULL, NULL, NULL, 'system', 'info', 'FactoryIQ Portal Ready', 'Live manufacturing KPIs, SQL audit triggers, and automated alerts are active across 4 sites.', 'system', 0, 0, 'system:welcome');
