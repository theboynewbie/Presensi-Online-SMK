import React, { useEffect, useRef, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, MapPin, QrCode, CheckCircle2, AlertTriangle, RefreshCw } from 'lucide-react';

function getOrCreateDeviceId() {
    let id = localStorage.getItem('smkn1_device_id');
    if (!id) {
        id = 'dev-' + (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now());
        localStorage.setItem('smkn1_device_id', id);
    }
    return id;
}

export default function StudentScan({ schoolLocation, isLocalEnv }) {
    const [coords, setCoords] = useState(null);
    const [gpsError, setGpsError] = useState('');
    const [photoBase64, setPhotoBase64] = useState('');
    const [cameraActive, setCameraActive] = useState(false);
    const [cameraError, setCameraError] = useState('');
    const [qrPayload, setQrPayload] = useState('');
    const [scanningQr, setScanningQr] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [result, setResult] = useState(null);

    const videoRef = useRef(null);
    const streamRef = useRef(null);
    const qrScannerRef = useRef(null);

    // 1. Acquire GPS
    const requestGps = () => {
        setGpsError('');
        if (!navigator.geolocation) {
            setGpsError('Browser tidak mendukung GPS.');
            return;
        }
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                setCoords({
                    latitude: pos.coords.latitude,
                    longitude: pos.coords.longitude,
                    accuracy: pos.coords.accuracy,
                });
            },
            (err) => {
                setGpsError('Gagal mengambil lokasi GPS: ' + err.message);
            },
            { enableHighAccuracy: true, timeout: 10000 }
        );
    };

    const simulateSchoolGps = () => {
        setGpsError('');
        setCoords({
            latitude: schoolLocation.latitude,
            longitude: schoolLocation.longitude,
            accuracy: 12,
            simulated: true,
        });
    };

    useEffect(() => {
        requestGps();
        return () => {
            stopCamera();
            stopQrScanner();
        };
    }, []);

    // 2. Live Camera Selfie (getUserMedia, anti-gallery)
    const startCamera = async () => {
        setCameraError('');
        await stopQrScanner();
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
                audio: false,
            });
            streamRef.current = stream;
            setCameraActive(true);
            setTimeout(() => {
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                }
            }, 100);
        } catch (err) {
            setCameraError('Kamera tidak dapat diakses: ' + err.message);
        }
    };

    const stopCamera = () => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach((t) => t.stop());
            streamRef.current = null;
        }
        setCameraActive(false);
    };

    const captureSelfie = () => {
        if (!videoRef.current) return;
        const canvas = document.createElement('canvas');
        const targetW = 480;
        const ratio = videoRef.current.videoHeight / (videoRef.current.videoWidth || 1);
        canvas.width = targetW;
        canvas.height = Math.round(targetW * ratio) || 360;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/jpeg', 0.72);
        setPhotoBase64(compressed);
        stopCamera();
    };

    // 3. Dynamic QR Scanner
    const startQrScanner = async () => {
        stopCamera();
        setScanningQr(true);
        setTimeout(async () => {
            try {
                const scanner = new Html5Qrcode('qr-reader-box');
                qrScannerRef.current = scanner;
                await scanner.start(
                    { facingMode: 'environment' },
                    { fps: 10, qrbox: { width: 220, height: 220 } },
                    (decodedText) => {
                        setQrPayload(decodedText);
                        stopQrScanner();
                    }
                );
            } catch (err) {
                setScanningQr(false);
                setResult({ ok: false, message: 'Gagal membuka scanner QR kamera: ' + err });
            }
        }, 150);
    };

    const stopQrScanner = async () => {
        if (qrScannerRef.current) {
            try {
                await qrScannerRef.current.stop();
                await qrScannerRef.current.clear();
            } catch (_) {}
            qrScannerRef.current = null;
        }
        setScanningQr(false);
    };

    const fetchGateTokenForLocalTest = async () => {
        const res = await fetch('/qr/gate-token?type=gate_in');
        const json = await res.json();
        setQrPayload(json.payload);
    };

    const submitPresensi = async () => {
        setResult(null);
        if (!coords) {
            setResult({ ok: false, message: 'Lokasi GPS belum didapatkan.' });
            return;
        }
        if (!photoBase64) {
            setResult({ ok: false, message: 'Foto selfie kamera langsung wajib diambil.' });
            return;
        }
        if (!qrPayload) {
            setResult({ ok: false, message: 'Kode QR presensi belum dipindai.' });
            return;
        }

        setSubmitting(true);
        try {
            const csrf = document.cookie
                .split('; ')
                .find((row) => row.startsWith('XSRF-TOKEN='))
                ?.split('=')[1];

            const res = await fetch('/siswa/presensi', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-XSRF-TOKEN': csrf ? decodeURIComponent(csrf) : '',
                },
                body: JSON.stringify({
                    qr_payload: qrPayload,
                    latitude: coords.latitude,
                    longitude: coords.longitude,
                    accuracy: coords.accuracy,
                    device_id: getOrCreateDeviceId(),
                    device_name: navigator.userAgent.slice(0, 80),
                    photo_base64: photoBase64,
                }),
            });

            const json = await res.json();
            setResult({ ok: res.ok && json.ok, message: json.message, zone: json.zone });
            if (res.ok && json.ok) {
                setTimeout(() => router.visit('/siswa/dashboard'), 1800);
            }
        } catch (e) {
            setResult({ ok: false, message: 'Terjadi kesalahan jaringan: ' + e.message });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <AppLayout title="Scan Presensi Anti Titip Absen">
            <Head title="Scan Presensi" />

            {result && (
                <div
                    className={`rounded-xl border p-4 flex items-start gap-3 ${
                        result.ok ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-rose-50 border-rose-200 text-rose-900'
                    }`}
                >
                    {result.ok ? <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" /> : <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />}
                    <div>
                        <div className="font-semibold text-sm">{result.message}</div>
                        {result.zone && <div className="text-xs mt-0.5">Zona terverifikasi: {result.zone}</div>}
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Step 1: GPS Geofencing */}
                <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                    <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
                        <MapPin className="w-4 h-4 text-[#0f2b5b]" aria-hidden="true" />
                        <span>1. Validasi Lokasi GPS</span>
                    </div>
                    <p className="text-xs text-slate-500">
                        Target: {schoolLocation.name} (Radius {schoolLocation.radius_meters}m)
                    </p>
                    {coords ? (
                        <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800">
                            Koordinat siap: {coords.latitude.toFixed(5)}, {coords.longitude.toFixed(5)} (Akurasi ±{Math.round(coords.accuracy)}m)
                            {coords.simulated && <div className="font-semibold mt-1">[Mode Simulasi GPS Kampus]</div>}
                        </div>
                    ) : (
                        <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800">
                            {gpsError || 'Sedang mencari titik GPS...'}
                        </div>
                    )}
                    <div className="flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={requestGps}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 text-xs font-medium hover:bg-slate-50 min-h-[44px]"
                        >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>Refresh GPS</span>
                        </button>
                        {isLocalEnv && (
                            <button
                                type="button"
                                onClick={simulateSchoolGps}
                                className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-medium min-h-[44px]"
                            >
                                Simulasi GPS Kampus (Dev)
                            </button>
                        )}
                    </div>
                </div>

                {/* Step 2: Live Selfie */}
                <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                    <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
                        <Camera className="w-4 h-4 text-[#0f2b5b]" aria-hidden="true" />
                        <span>2. Selfie Kamera Langsung</span>
                    </div>
                    <p className="text-xs text-slate-500">Unggah galeri dinonaktifkan untuk mencegah titip absen.</p>

                    {cameraError && <div className="text-xs text-rose-600">{cameraError}</div>}

                    {cameraActive ? (
                        <div className="space-y-2">
                            <video ref={videoRef} autoPlay playsInline className="w-full rounded-lg bg-black aspect-video object-cover" />
                            <button
                                type="button"
                                onClick={captureSelfie}
                                className="w-full py-2.5 rounded-lg bg-[#0f2b5b] text-white text-xs font-semibold min-h-[44px]"
                            >
                                Ambil Foto Selfie
                            </button>
                        </div>
                    ) : photoBase64 ? (
                        <div className="space-y-2">
                            <img src={photoBase64} alt="Selfie Presensi" className="w-full rounded-lg aspect-video object-cover border border-slate-200" />
                            <button
                                type="button"
                                onClick={startCamera}
                                className="w-full py-2 rounded-lg border border-slate-300 text-xs font-medium hover:bg-slate-50 min-h-[44px]"
                            >
                                Foto Ulang
                            </button>
                        </div>
                    ) : (
                        <button
                            type="button"
                            onClick={startCamera}
                            className="w-full py-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold min-h-[44px]"
                        >
                            Buka Kamera Selfie
                        </button>
                    )}
                </div>

                {/* Step 3: Dynamic QR */}
                <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                    <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
                        <QrCode className="w-4 h-4 text-[#0f2b5b]" aria-hidden="true" />
                        <span>3. Scan Dynamic QR</span>
                    </div>
                    <p className="text-xs text-slate-500">Arahkan kamera ke layar QR gerbang atau proyektor kelas.</p>

                    {scanningQr && <div id="qr-reader-box" className="w-full rounded-lg overflow-hidden border border-slate-200" />}

                    <div className="flex flex-wrap gap-2">
                        {!scanningQr ? (
                            <button
                                type="button"
                                onClick={startQrScanner}
                                className="px-4 py-2.5 rounded-lg bg-[#0f2b5b] text-white text-xs font-semibold min-h-[44px]"
                            >
                                Buka Scanner QR
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={stopQrScanner}
                                className="px-4 py-2.5 rounded-lg bg-rose-600 text-white text-xs font-semibold min-h-[44px]"
                            >
                                Tutup Scanner
                            </button>
                        )}
                        {isLocalEnv && (
                            <button
                                type="button"
                                onClick={fetchGateTokenForLocalTest}
                                className="px-3 py-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium min-h-[44px]"
                            >
                                Ambil Token QR Gerbang (Dev)
                            </button>
                        )}
                    </div>

                    <div>
                        <label htmlFor="qr_payload" className="block text-xs font-medium text-slate-600 mb-1">
                            Token QR Terbaca / Tempel Manual:
                        </label>
                        <input
                            id="qr_payload"
                            type="text"
                            value={qrPayload}
                            onChange={(e) => setQrPayload(e.target.value)}
                            placeholder="Hasil scan QR muncul di sini..."
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
                        />
                    </div>
                </div>
            </div>

            {/* Final Submit */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="text-xs text-slate-600">
                    Pastikan 3 langkah di atas (GPS, Selfie Langsung, dan Dynamic QR) sudah terisi sebelum mengirim presensi.
                </div>
                <button
                    type="button"
                    onClick={submitPresensi}
                    disabled={submitting}
                    className="w-full md:w-auto px-6 py-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm transition disabled:opacity-60 min-h-[48px]"
                >
                    {submitting ? 'Memvalidasi 4 Lapis Keamanan...' : 'Kirim Presensi Sekarang'}
                </button>
            </div>
        </AppLayout>
    );
}
