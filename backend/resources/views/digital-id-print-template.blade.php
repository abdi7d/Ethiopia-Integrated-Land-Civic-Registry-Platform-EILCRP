<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Digital ID Card — {{ $fullName ?? 'Credential' }}</title>
<?php
$idTitle = 'Residential Digital ID';
if (isset($digitalIdType)) {
    $parts = explode('_', $digitalIdType);
    $word = ucfirst($parts[0] ?? 'Resident');
    $idTitle = "$word Digital ID";
    if (str_contains($digitalIdType, 'residential')) $idTitle = 'Residential Digital ID';
    if (str_contains($digitalIdType, 'educational')) $idTitle = 'Educational Digital ID';
    if (str_contains($digitalIdType, 'commercial')) $idTitle = 'Commercial Digital ID';
    if (str_contains($digitalIdType, 'government')) $idTitle = 'Government Digital ID';
    if (str_contains($digitalIdType, 'healthcare')) $idTitle = 'Healthcare Digital ID';
}

$effectiveQrUrl = !empty($qrImageUrl)
    ? $qrImageUrl
    : ('https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=' . urlencode($qrToken ?? 'ETH-RESIDENT'));
?>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
            background: #ffffff;
            color: #12131a;
            padding: 15px;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
        }

        .container {
            max-width: 760px;
            margin: 0 auto;
            display: flex;
            flex-direction: column;
            gap: 20px;
        }

        /* ─── Card Box ─── */
        .id-card {
            background: #ffffff;
            border: 2px solid #062645;
            overflow: hidden;
            page-break-inside: avoid;
            position: relative;
            background-image: repeating-linear-gradient(45deg, rgba(6,38,69,0.04) 0, rgba(6,38,69,0.04) 1px, transparent 0, transparent 10px);
        }

        /* Prominent Security Guilloche Watermark */
        .security-bg {
            position: absolute;
            inset: 0;
            opacity: 0.10;
            pointer-events: none;
            background-image: radial-gradient(#062645 1.5px, transparent 1.5px);
            background-size: 16px 16px;
        }

        .watermark-seal {
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            width: 220px;
            height: 220px;
            opacity: 0.12;
            pointer-events: none;
        }

        /* ─── Ethiopian flag strip (Green / Yellow / Red) ─── */
        .flag-strip {
            display: flex;
            height: 5px;
            width: 100%;
            position: relative;
            z-index: 10;
        }
        .flag-green  { flex: 1; background: #16a34a; }
        .flag-yellow { flex: 1; background: #facc15; }
        .flag-red    { flex: 1; background: #dc2626; }

        /* ─── Executive Header ─── */
        .card-header {
            background: #062645;
            color: #ffffff;
            padding: 12px 18px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            position: relative;
            z-index: 10;
        }

        .header-authority {
            font-size: 7.5pt;
            font-weight: 900;
            color: rgba(255,255,255,0.55);
            text-transform: uppercase;
            letter-spacing: 2px;
        }

        .header-title {
            font-size: 12.5pt;
            font-weight: 900;
            color: #ffffff;
            text-transform: uppercase;
            letter-spacing: 1px;
            margin-top: 1px;
        }

        /* ─── Front Card Body ─── */
        .card-body {
            padding: 18px;
            display: flex;
            gap: 20px;
            align-items: flex-start;
            position: relative;
            z-index: 10;
        }

        .photo-col {
            width: 135px;
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 8px;
            flex-shrink: 0;
        }

        .photo-box {
            width: 125px;
            height: 155px;
            background: #ffffff;
            border: 1.5px solid #cbd5e1;
            overflow: hidden;
            display: flex;
            align-items: center;
            justify-content: center;
        }

        .photo-box img {
            width: 100%;
            height: 100%;
            object-fit: cover;
        }

        .barcode-box {
            width: 100%;
            background: #ffffff;
            border: 1px solid #cbd5e1;
            padding: 4px;
            display: flex;
            flex-direction: column;
            align-items: center;
        }

        .barcode-lines {
            height: 20px;
            width: 100%;
            background: repeating-linear-gradient(
                90deg,
                #062645,
                #062645 2px,
                #ffffff 2px,
                #ffffff 4px,
                #062645 4px,
                #062645 7px,
                #ffffff 7px,
                #ffffff 9px
            );
        }

        .info-col {
            flex: 1;
            display: flex;
            flex-direction: column;
            gap: 10px;
        }

        .name-box {
            border-bottom: 1px solid rgba(203, 213, 225, 0.8);
            padding-bottom: 6px;
        }

        .name-label {
            font-size: 7pt;
            font-weight: 900;
            color: #94a3b8;
            text-transform: uppercase;
            letter-spacing: 1.5px;
        }

        .name-val {
            font-size: 15pt;
            font-weight: 900;
            color: #062645;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin-top: 1px;
        }

        .id-number-box {
            background: #062645;
            color: #ffffff;
            padding: 6px 14px;
            display: inline-block;
        }

        .id-number-label {
            font-size: 6.5pt;
            font-weight: 900;
            color: rgba(255,255,255,0.5);
            text-transform: uppercase;
            letter-spacing: 1.5px;
        }

        .id-number-val {
            font-size: 12pt;
            font-weight: 900;
            font-family: 'Courier New', monospace;
            letter-spacing: 2px;
            margin-top: 1px;
        }

        .grid-fields {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 8px 18px;
        }

        .field { display: flex; flex-direction: column; }

        .field-lbl {
            font-size: 7pt;
            font-weight: 900;
            color: #64748b;
            text-transform: uppercase;
            letter-spacing: 1px;
            margin-bottom: 1px;
        }

        .field-val {
            font-size: 9.5pt;
            font-weight: 800;
            color: #1e293b;
        }

        /* ─── Footer ─── */
        .card-footer {
            background: #f8fafc;
            border-top: 1px solid #e2e8f0;
            padding: 8px 18px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            position: relative;
            z-index: 10;
        }

        .footer-dates {
            display: flex;
            gap: 20px;
        }

        .footer-date-lbl {
            font-size: 7pt;
            font-weight: 900;
            color: #94a3b8;
            text-transform: uppercase;
            letter-spacing: 1px;
        }

        .footer-date-val {
            font-size: 9pt;
            font-weight: 800;
            color: #1e293b;
        }

        .verified-badge {
            background: #ecfdf5;
            color: #047857;
            border: 1px solid #a7f3d0;
            font-weight: 900;
            font-size: 8pt;
            text-transform: uppercase;
            letter-spacing: 1px;
            padding: 3px 8px;
        }

        /* ─── Back Card Details (Clean QR, No Gray Box) ─── */
        .back-body {
            padding: 18px;
            display: flex;
            gap: 20px;
            align-items: center;
            position: relative;
            z-index: 10;
        }

        .back-left-col {
            flex: 1;
            display: flex;
            flex-direction: column;
            gap: 10px;
        }

        .back-section {
            border-bottom: 1px solid rgba(203, 213, 225, 0.8);
            padding-bottom: 10px;
        }

        .back-section-title {
            font-size: 7pt;
            font-weight: 900;
            color: #94a3b8;
            text-transform: uppercase;
            letter-spacing: 1.5px;
            margin-bottom: 6px;
        }

        .back-grid-2 {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 8px 14px;
        }

        .credentials-box {
            background: rgba(248, 250, 252, 0.9);
            border: 1px solid #e2e8f0;
            padding: 8px 12px;
        }

        .legal-text {
            font-size: 7pt;
            color: #475569;
            line-height: 1.4;
        }

        .qr-side-col {
            width: 155px;
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 6px;
            flex-shrink: 0;
        }

        .big-qr-box {
            width: 145px;
            height: 145px;
            display: flex;
            align-items: center;
            justify-content: center;
        }

        .big-qr-box img {
            width: 100%;
            height: 100%;
            object-fit: contain;
        }

        /* ─── Action Bar (screen only) ─── */
        .action-bar {
            position: fixed;
            top: 0; left: 0; right: 0;
            background: #062645;
            color: #fff;
            padding: 10px 20px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            z-index: 999;
            box-shadow: 0 2px 10px rgba(0,0,0,0.3);
        }

        .action-bar-btn {
            background: #ef233c;
            color: #fff;
            padding: 8px 18px;
            font-weight: 900;
            font-size: 9pt;
            text-transform: uppercase;
            letter-spacing: 1px;
            border: none;
            cursor: pointer;
        }

        body.has-top-bar { padding-top: 60px; }

        @media print {
            .action-bar { display: none !important; }
            body { background: white !important; padding: 0 !important; }
            .container { max-width: 100% !important; gap: 14px !important; }
            .id-card { box-shadow: none !important; border: 1.5px solid #062645 !important; }
            @page { size: A4 portrait; margin: 10mm; }
        }
    </style>
</head>
<body class="has-top-bar">

    <div class="action-bar">
        <span style="font-weight: 900; text-transform: uppercase; letter-spacing: 1.5px; font-size: 10.5pt;">
            Official Digital ID Credential — Gelan Subcity Land Administration
        </span>
        <button class="action-bar-btn" onclick="window.print()">Print Official ID Card</button>
    </div>

    <div class="container">

        <!-- ══════════════════════════════════════════════════════════════ -->
        <!--  1. FRONT FACE                                                 -->
        <!-- ══════════════════════════════════════════════════════════════ -->
        <div class="id-card">
            <!-- Ethiopian flag strip -->
            <div class="flag-strip">
                <div class="flag-green"></div>
                <div class="flag-yellow"></div>
                <div class="flag-red"></div>
            </div>

            <!-- Header with Borderless Dual Flags on Right Side -->
            <div class="card-header">
                <div>
                    <p class="header-authority">{{ $jurisdiction ?? 'Gelan Subcity Administration' }} — Oromia Region</p>
                    <h1 class="header-title">{{ $idTitle }}</h1>
                </div>

                <div style="display: flex; align-items: center; gap: 8px;">
                    <!-- Oromia Flag (Borderless) -->
                    <svg viewBox="0 0 60 40" style="width: 34px; height: 22px; flex-shrink: 0;">
                        <rect width="60" height="13.33" fill="#dc2626" />
                        <rect y="13.33" width="60" height="13.33" fill="#ffffff" />
                        <rect y="26.66" width="60" height="13.34" fill="#000000" />
                        <g transform="translate(30, 20) scale(0.65)">
                            <path d="M-2,7 L-1,0 L-5,-2 L-2,-2 L0,0 L2,-2 L5,-2 L1,0 L2,7 Z" fill="#3f1d0b" />
                            <circle cx="0" cy="-4" r="5.2" fill="#15803d" />
                            <circle cx="-4.2" cy="-3" r="3.7" fill="#16a34a" />
                            <circle cx="4.2" cy="-3" r="3.7" fill="#16a34a" />
                            <circle cx="-2.2" cy="-6.8" r="3.7" fill="#22c55e" />
                            <circle cx="2.2" cy="-6.8" r="3.7" fill="#22c55e" />
                            <circle cx="0" cy="-7.8" r="3.2" fill="#15803d" />
                        </g>
                    </svg>
                    <!-- Ethiopian Flag (Borderless) -->
                    <svg viewBox="0 0 60 40" style="width: 34px; height: 22px; flex-shrink: 0;">
                        <rect width="60" height="13.33" fill="#16a34a" />
                        <rect y="13.33" width="60" height="13.33" fill="#facc15" />
                        <rect y="26.66" width="60" height="13.34" fill="#dc2626" />
                        <circle cx="30" cy="20" r="5.8" fill="#1d4ed8" />
                        <polygon points="30,15.2 31.5,19 35.2,19 32.2,21.3 33.3,24.8 30,22.6 26.7,24.8 27.8,21.3 24.8,19 28.5,19" fill="#facc15" />
                    </svg>
                </div>
            </div>

            <!-- Body -->
            <div class="card-body">
                <!-- Photo + Barcode Column -->
                <div class="photo-col">
                    <div class="photo-box">
                        <img src="{{ !empty($personPhotoUrl) ? $personPhotoUrl : asset('default_resident_avatar.jpg') }}" 
                             alt="Photo"
                             onerror="this.src='{{ asset('default_resident_avatar.jpg') }}';"
                             style="width: 100%; height: 100%; object-fit: cover; object-position: top;">
                    </div>
                    <!-- Front Barcode -->
                    <div class="barcode-box">
                        <div class="barcode-lines"></div>
                        <span style="font-family: 'Courier New', monospace; font-size: 6.8pt; font-weight: bold; color: #062645; letter-spacing: 0.5px; margin-top: 2px; white-space: nowrap;">
                            {{ $idNumber ?? 'ET-RS-2026' }}
                        </span>
                    </div>
                </div>

                <!-- Info Column -->
                <div class="info-col">
                    <div class="name-box">
                        <div class="name-label">Full Name</div>
                        <div class="name-val">{{ strtoupper($fullName ?? '—') }}</div>
                    </div>

                    <div class="id-number-box">
                        <div class="id-number-label">Resident ID No.</div>
                        <div class="id-number-val">{{ $idNumber ?? '—' }}</div>
                    </div>

                    <div class="grid-fields">
                        <div class="field">
                            <div class="field-lbl">Date of Birth</div>
                            <div class="field-val">{{ $dateOfBirth ?? '—' }}</div>
                        </div>
                        <div class="field">
                            <div class="field-lbl">Place of Birth</div>
                            <div class="field-val">{{ $birthPlace ?? 'Gelan, Oromia' }}</div>
                        </div>
                        <div class="field">
                            <div class="field-lbl">Gender</div>
                            <div class="field-val">{{ $gender ?? '—' }}</div>
                        </div>
                        <div class="field">
                            <div class="field-lbl">Nationality</div>
                            <div class="field-val">{{ $nationality ?? 'Ethiopian' }}</div>
                        </div>
                        <div class="field">
                            <div class="field-lbl">Fayda FIN</div>
                            <div class="field-val" style="font-family: 'Courier New', monospace;">{{ $fayda ?? '—' }}</div>
                        </div>
                        <div class="field">
                            <div class="field-lbl">Occupation</div>
                            <div class="field-val">{{ $occupation ?? '—' }}</div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Footer -->
            <div class="card-footer">
                <div class="footer-dates">
                    <div>
                        <div class="footer-date-lbl">Issued Date</div>
                        <div class="footer-date-val">{{ $issuedDate ?? '—' }}</div>
                    </div>
                    <div>
                        <div class="footer-date-lbl">Expiration Date</div>
                        <div class="footer-date-val" style="color: #dc2626;">{{ $expiryDate ?? '—' }}</div>
                    </div>
                </div>
                <div class="verified-badge">● OFFICIAL VERIFIED</div>
            </div>
        </div>

        <!-- ══════════════════════════════════════════════════════════════ -->
        <!--  2. BACK FACE                                                  -->
        <!-- ══════════════════════════════════════════════════════════════ -->
        <div class="id-card">
            <!-- Ethiopian flag strip -->
            <div class="flag-strip">
                <div class="flag-green"></div>
                <div class="flag-yellow"></div>
                <div class="flag-red"></div>
            </div>

            <!-- Header -->
            <div class="card-header">
                <div>
                    <p class="header-authority">Official Credential Specifications &amp; Biometric Security</p>
                    <h1 class="header-title">{{ $jurisdiction ?? 'Gelan Subcity' }} Land Administration Bureau</h1>
                </div>
                <div style="font-family: 'Courier New', monospace; font-size: 9.5pt; font-weight: bold; color: #cbd5e1;">
                    {{ $idNumber ?? '—' }}
                </div>
            </div>

            <!-- Back Body: Details on Left, Clean Large QR on Right (No Gray Box) -->
            <div class="back-body">
                <!-- Left Details -->
                <div class="back-left-col">
                    <div class="back-section">
                        <div class="back-section-title">Personal Record</div>
                        <div class="back-grid-2">
                            <div class="field">
                                <div class="field-lbl">Mother's Name</div>
                                <div class="field-val">{{ $motherName ?? '—' }}</div>
                            </div>
                            <div class="field">
                                <div class="field-lbl">Marital Status</div>
                                <div class="field-val">{{ $maritalStatus ?? '—' }}</div>
                            </div>
                            <div class="field">
                                <div class="field-lbl">Phone Number</div>
                                <div class="field-val" style="font-family: 'Courier New', monospace;">{{ $person->phone ?? '—' }}</div>
                            </div>
                            <div class="field">
                                <div class="field-lbl">Nationality</div>
                                <div class="field-val">{{ $nationality ?? 'Ethiopian' }}</div>
                            </div>
                        </div>
                    </div>

                    <!-- Portal Credentials -->
                    @if(!empty($portalUsername) && $portalUsername !== '—')
                    <div class="credentials-box">
                        <div class="back-section-title" style="margin-bottom: 6px;">Property Portal Access</div>
                        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
                            <div class="field">
                                <div class="field-lbl">Portal Username</div>
                                <div class="field-val" style="font-family: 'Courier New', monospace; color: #062645;">{{ $portalUsername }}</div>
                            </div>
                            <div class="field">
                                <div class="field-lbl">Initial PIN</div>
                                <div class="field-val" style="font-family: 'Courier New', monospace; color: #062645;">{{ $portalPassword ?? '—' }}</div>
                            </div>
                        </div>
                    </div>
                    @endif

                    <!-- Legal Statement -->
                    <div class="legal-text">
                        This credential is valid for 5 years from issuance and serves as official proof of identity and residency. Issued under the sovereign authority of Gelan Subcity Land Administration Bureau, Oromia Region, Ethiopia. Non-transferable.
                    </div>
                </div>

                <!-- Right Side: Clean Large QR Code (Seamless on White Card) -->
                <div class="qr-side-col">
                    <div style="font-size: 7.5pt; font-weight: 900; color: #062645; text-transform: uppercase; text-align: center;">
                        Digital Authentication
                    </div>
                    <div class="big-qr-box">
                        <img src="{{ $effectiveQrUrl }}" alt="Digital ID QR Code">
                    </div>
                    <span style="font-size: 7pt; font-weight: bold; color: #64748b; text-transform: uppercase; text-align: center;">
                        Scan to Verify
                    </span>
                </div>
            </div>

            <!-- Footer -->
            <div class="card-footer" style="color: #64748b; font-size: 8.5pt; font-weight: 700; text-transform: uppercase;">
                <span>Land Administration Bureau — Gelan Subcity</span>
                <span style="color: #047857;">● Authenticated Sovereign Credential</span>
            </div>
        </div>

    </div>

    <script>
        window.onbeforeprint = function() { document.body.classList.remove('has-top-bar'); };
        window.onafterprint = function() { document.body.classList.add('has-top-bar'); };
    </script>
</body>
</html>
