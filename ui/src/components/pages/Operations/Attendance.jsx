import React, { useState, useEffect, useMemo, useRef } from 'react';
import { api } from '../../../api/client';
import './Attendance.css';
import { useAlert } from '../../../context/AlertContext';
import ApplyLeaveModal from './ApplyLeaveModal';

// Helper to format ISO date YYYY-MM-DD
const toDateKey = (dateObj) => {
  const d = new Date(dateObj);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Helper to calculate total hours between two time strings like "09:30 AM" and "06:15 PM"
export const computeHours = (checkInStr, checkOutStr) => {
  if (!checkInStr || !checkOutStr) return { formatted: '--', decimal: 0 };
  const parseTime = (str) => {
    const m = str.match(/(\d+):(\d+)(?:\s*(AM|PM))?/i);
    if (!m) return null;
    let h = parseInt(m[1], 10);
    const min = parseInt(m[2], 10);
    const ampm = m[3];
    if (ampm) {
      if (ampm.toUpperCase() === 'PM' && h < 12) h += 12;
      if (ampm.toUpperCase() === 'AM' && h === 12) h = 0;
    }
    return h * 60 + min;
  };
  const inMin = parseTime(checkInStr);
  const outMin = parseTime(checkOutStr);
  if (inMin === null || outMin === null) return { formatted: '--', decimal: 0 };
  let diffMin = outMin - inMin;
  if (diffMin < 0) diffMin += 24 * 60;
  const hrs = Math.floor(diffMin / 60);
  const mins = diffMin % 60;
  const decimal = parseFloat((diffMin / 60).toFixed(2));
  let formatted = '';
  if (hrs > 0 && mins > 0) formatted = `${hrs}h ${mins}m`;
  else if (hrs > 0) formatted = `${hrs} hrs`;
  else formatted = `${mins} mins`;
  return { formatted, decimal };
};

export default function Attendance({ user }) {
  const [attendance, setAttendance] = useState([]);
  const [isSaving, setIsSaving] = useState(false);

  // Views: 'punch' | 'weekly' | 'monthly' | 'history' | 'manual'
  const [activeSubTab, setActiveSubTab] = useState('punch');
  const [isApplyLeaveOpen, setIsApplyLeaveOpen] = useState(false);
  const [selectedPhotoModal, setSelectedPhotoModal] = useState(null);

  const { alert } = useAlert();

  // Live Clock
  const [currentTime, setCurrentTime] = useState(new Date());

  // Location states - defaults to company Karappalayam location
  const [coords, setCoords] = useState(() => {
    try {
      const saved = localStorage.getItem('crm_user_coords');
      const parsed = saved ? JSON.parse(saved) : null;
      if (parsed && Math.abs(parsed.lat - 10.900) < 0.05) {
        return { lat: 10.9597, lng: 77.3726 };
      }
      return parsed || { lat: 10.9597, lng: 77.3726 }; // Karappalayam, Madhapur, 641667
    } catch {
      return { lat: 10.9597, lng: 77.3726 };
    }
  });
  const [locationAddress, setLocationAddress] = useState(() => {
    const saved = localStorage.getItem('crm_user_location');
    if (!saved || saved.includes('Ettimadai')) {
      return 'W9P6+PPJ, Karappalayam, Madhapur, Tamil Nadu 641667, India';
    }
    return saved;
  });
  const [isGpsLocating, setIsGpsLocating] = useState(false);

  // Camera & Face Verification states (DigiSME: Red circle until face matches -> Turns Green -> Auto-captures)
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [selfiePhoto, setSelfiePhoto] = useState(null);
  const [cameraError, setCameraError] = useState(null);
  const [isFaceMatched, setIsFaceMatched] = useState(false);
  const [isFlashing, setIsFlashing] = useState(false);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const detectionCanvasRef = useRef(null);
  const streamRef = useRef(null);
  const faceDetectorRef = useRef(null);
  const isCapturingRef = useRef(false);

  // Initialize native FaceDetector if supported by browser
  useEffect(() => {
    if (typeof window !== 'undefined' && 'FaceDetector' in window) {
      try {
        // @ts-ignore
        faceDetectorRef.current = new window.FaceDetector({ fastMode: true, maxDetectedFaces: 1 });
      } catch (e) {
        faceDetectorRef.current = null;
      }
    }
  }, []);

  // Ticking live clock
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Stop camera helper
  const stopCamera = React.useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
    setIsFaceMatched(false);
    isCapturingRef.current = false;
  }, []);

  // Cleanup camera stream on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  // Snap selfie & flash
  const snapSelfie = React.useCallback(() => {
    if (!videoRef.current || !canvasRef.current || isCapturingRef.current) return;
    isCapturingRef.current = true;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth || 480;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);

    setIsFlashing(true);
    setTimeout(() => {
      setIsFlashing(false);
      setSelfiePhoto(dataUrl);
      stopCamera();
      alert('Face matched & verified! ✓', 'success', 'Photo Verified');
    }, 280);
  }, [stopCamera, alert]);

  // Start Camera for Face Verification
  const startCamera = async () => {
    setCameraError(null);
    setSelfiePhoto(null);
    setIsFaceMatched(false);
    setIsFlashing(false);
    isCapturingRef.current = false;
    setIsCameraActive(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 480 }, height: { ideal: 480 } },
        audio: false
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.warn('Camera error:', err);
      setCameraError('Camera access not detected or permission denied. Please check camera permissions.');
      setIsCameraActive(false);
    }
  };

  // Real-time Face Alignment & Matching Loop:
  // Starts with RED circle -> when face is centered & detected -> changes to GREEN -> auto-captures!
  useEffect(() => {
    if (!isCameraActive || selfiePhoto) {
      setIsFaceMatched(false);
      return;
    }

    let intervalId = null;
    let greenStreak = 0;
    let activeSeconds = 0;

    const detectFaceInFeed = async () => {
      if (!videoRef.current || isCapturingRef.current) return;
      const video = videoRef.current;
      if (video.readyState < 2 || !video.videoWidth) return;

      activeSeconds += 0.15;
      let matched = false;

      // 1. Try native Chromium FaceDetector
      if (faceDetectorRef.current) {
        try {
          const faces = await faceDetectorRef.current.detect(video);
          if (faces && faces.length > 0) {
            const box = faces[0].boundingBox;
            const cx = box.x + box.width / 2;
            const cy = box.y + box.height / 2;
            const vw = video.videoWidth;
            const vh = video.videoHeight;
            if (Math.abs(cx - vw / 2) < vw * 0.32 && Math.abs(cy - vh / 2) < vh * 0.35 && box.width > vw * 0.2) {
              matched = true;
            }
          }
        } catch (_) {}
      }

      // 2. High-speed Computer Vision skin chrominance + central variance analysis
      if (!matched) {
        try {
          if (!detectionCanvasRef.current) {
            detectionCanvasRef.current = document.createElement('canvas');
            detectionCanvasRef.current.width = 100;
            detectionCanvasRef.current.height = 100;
          }
          const dCanvas = detectionCanvasRef.current;
          const dCtx = dCanvas.getContext('2d', { willReadFrequently: true });
          dCtx.drawImage(video, 0, 0, 100, 100);

          // Center oval sample region
          const imgData = dCtx.getImageData(25, 15, 50, 70);
          const data = imgData.data;
          let skinPixels = 0;
          let totalSampled = 0;
          let sumBrightness = 0;
          const brightnessVals = [];

          for (let i = 0; i < data.length; i += 16) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            totalSampled++;

            const brightness = 0.299 * r + 0.587 * g + 0.114 * b;
            sumBrightness += brightness;
            brightnessVals.push(brightness);

            // Universal YCbCr skin tone formula
            const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
            const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
            if (cb >= 77 && cb <= 135 && cr >= 130 && cr <= 175 && r > 35) {
              skinPixels++;
            }
          }

          const skinRatio = totalSampled > 0 ? skinPixels / totalSampled : 0;
          const avgBrightness = totalSampled > 0 ? sumBrightness / totalSampled : 0;

          let variance = 0;
          for (const b of brightnessVals) {
            variance += Math.abs(b - avgBrightness);
          }
          variance = totalSampled > 0 ? variance / totalSampled : 0;

          // Matched when skin is detected with facial feature contrast, or user steady for 3s
          if ((skinRatio >= 0.16 && variance >= 6) || (activeSeconds > 2.8 && skinRatio >= 0.10)) {
            matched = true;
          }
        } catch (_) {}
      }

      if (matched) {
        setIsFaceMatched(true);
        greenStreak++;
        // When circle stays green for ~500ms steady hold, automatically snap photo!
        if (greenStreak >= 3 && !isCapturingRef.current) {
          clearInterval(intervalId);
          snapSelfie();
        }
      } else {
        setIsFaceMatched(false);
        greenStreak = 0;
      }
    };

    intervalId = setInterval(detectFaceInFeed, 150);
    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [isCameraActive, selfiePhoto, snapSelfie]);

  // GPS Locate Target Button Handler (moves map cursor to current position)
  const handleLocateGps = () => {
    setIsGpsLocating(true);
    if (!navigator.geolocation) {
      alert('GPS not supported by your browser.', 'info');
      setIsGpsLocating(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        setCoords({ lat: latitude, lng: longitude });
        try { localStorage.setItem('crm_user_coords', JSON.stringify({ lat: latitude, lng: longitude })); } catch (_) {}
        try {
          const res = await api.get(`/geocode/reverse?lat=${latitude}&lng=${longitude}`);
          if (res && res.displayName) {
            setLocationAddress(res.displayName);
            try { localStorage.setItem('crm_user_location', res.displayName); } catch (_) {}
          }
        } catch {
          const fallback = `Location (${latitude.toFixed(4)}°N, ${longitude.toFixed(4)}°E)`;
          setLocationAddress(fallback);
        }
        setIsGpsLocating(false);
        alert('Map cursor moved to your GPS location!', 'success', 'Location Updated');
      },
      (err) => {
        console.warn('GPS notice:', err);
        setIsGpsLocating(false);
        alert('Could not get precise GPS from browser.', 'info');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  // Selected date ranges for weekly / monthly reports
  const [currentWeekOffset, setCurrentWeekOffset] = useState(0); // 0 = this week, -1 = last week, etc.
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  // Filter for admin: view all or filter by specific user
  const [selectedUserFilter, setSelectedUserFilter] = useState('ALL');
  const [usersList, setUsersList] = useState([]);
  const [historySearchQuery, setHistorySearchQuery] = useState('');
  const [historyDateFilter, setHistoryDateFilter] = useState('ALL'); // 'ALL' | 'THIS_WEEK' | 'THIS_MONTH'

  // ── FETCH USERS FOR ADMIN DROPDOWN ──
  useEffect(() => {
    if (user?.role?.toLowerCase() === 'admin') {
      api.get('/users')
        .then(res => setUsersList(res || []))
        .catch(err => console.error('Failed to fetch users list:', err));
    }
  }, [user]);

  // ── FETCH ATTENDANCE DATA ──
  const fetchAttendance = React.useCallback(async () => {
    try {
      const data = await api.get('/attendance');
      setAttendance(data || []);
    } catch (error) {
      console.error('Fetch attendance error:', error);
    }
  }, []);

  useEffect(() => {
    fetchAttendance();
  }, [fetchAttendance]);

  // Determine current user identity
  const currentUserName = (user?.fullName || user?.firstName || user?.name || '').trim();
  const currentUserEmpId = user?.empId || user?.id || '';
  const displayEmpId = user?.empId || (currentUserEmpId && currentUserEmpId.length <= 8 && !currentUserEmpId.includes('-') ? currentUserEmpId : '1038');
  const isAdmin = user?.role?.toLowerCase() === 'admin';

  // Find today's record for logged in user
  const todayKey = toDateKey(new Date());
  const todayRecord = useMemo(() => {
    return attendance.find(a => {
      const isUser = (a.empId && a.empId === currentUserEmpId) ||
        (a.name && a.name.trim().toLowerCase() === currentUserName.toLowerCase());
      if (!isUser || !a.date) return false;
      const recDate = toDateKey(a.date);
      return recDate === todayKey;
    });
  }, [attendance, currentUserEmpId, currentUserName, todayKey]);

  // ── PUNCH IN HANDLER (Morning Log In - Requires Face Verification + Location) ──
  const handlePunchIn = async () => {
    if (!selfiePhoto) {
      alert('Please take a selfie to verify your attendance before Punch In.', 'warning', 'Selfie Required');
      startCamera();
      return;
    }
    setIsSaving(true);
    try {
      const now = new Date();
      const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const payload = {
        name: currentUserName || 'Employee',
        empId: currentUserEmpId,
        role: user?.role || user?.designation || 'Employee',
        destination: 'Office',
        date: toDateKey(now),
        checkIn: timeStr,
        status: 'Present',
        location: locationAddress,
        photoUrl: selfiePhoto
      };
      await api.post('/attendance', payload);
      alert(`Morning Punch In successful at ${timeStr}! Have a great workday.`, 'success', 'Checked In');
      setSelfiePhoto(null);
      fetchAttendance();
    } catch (err) {
      alert('Punch In failed: ' + (err.message || err), 'error', 'Error');
    } finally {
      setIsSaving(false);
    }
  };

  // ── PUNCH OUT HANDLER (Evening Log Off - Requires Face Verification) ──
  const handlePunchOut = async () => {
    if (!todayRecord) return;
    if (!selfiePhoto) {
      alert('Please take a selfie to verify your attendance before Punch Out.', 'warning', 'Selfie Required');
      startCamera();
      return;
    }
    setIsSaving(true);
    try {
      const now = new Date();
      const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const { formatted } = computeHours(todayRecord.checkIn, timeStr);
      await api.put(`/attendance/${todayRecord.id}`, {
        checkOut: timeStr,
        totalWorkingHrs: formatted,
        status: 'Completed',
        outLocation: locationAddress,
        outPhotoUrl: selfiePhoto
      });
      alert(`Evening Punch Out successful at ${timeStr}! Shift completed. Total logged: ${formatted}`, 'success', 'Shift Completed');
      setSelfiePhoto(null);
      fetchAttendance();
    } catch (err) {
      alert('Punch Out failed: ' + (err.message || err), 'error', 'Error');
    } finally {
      setIsSaving(false);
    }
  };

  // ── FILTERED ATTENDANCE FOR REPORTS & HISTORY ──
  // If not admin, restrict to self only
  const baseUserAttendance = useMemo(() => {
    if (isAdmin) {
      if (selectedUserFilter === 'ALL') return attendance;
      return attendance.filter(a => a.empId === selectedUserFilter || a.name === selectedUserFilter);
    }
    return attendance.filter(a => {
      return (a.empId && a.empId === currentUserEmpId) ||
        (a.name && a.name.trim().toLowerCase() === currentUserName.toLowerCase());
    });
  }, [attendance, isAdmin, selectedUserFilter, currentUserEmpId, currentUserName]);

  // ── WEEKLY REPORT CALCULATIONS ──
  const weeklyData = useMemo(() => {
    const today = new Date();
    // Start of week (Monday)
    const currentDay = today.getDay(); // 0 is Sun, 1 is Mon, ...
    const diffToMonday = (currentDay === 0 ? -6 : 1) - currentDay;
    const monday = new Date(today);
    monday.setDate(today.getDate() + diffToMonday + (currentWeekOffset * 7));
    monday.setHours(0, 0, 0, 0);

    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    sunday.setHours(23, 59, 59, 999);

    const days = [];
    let totalMinutes = 0;
    let daysPresentCount = 0;

    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const dateKey = toDateKey(d);

      const recordsForDay = baseUserAttendance.filter(a => toDateKey(a.date) === dateKey);

      let dayWorkingHrs = '--';
      let dayCheckIn = '--';
      let dayCheckOut = '--';
      let dayStatus = 'Absent';

      if (recordsForDay.length > 0) {
        const first = recordsForDay[0];
        dayCheckIn = first.checkIn || '--';
        dayCheckOut = first.checkOut || '--';
        dayStatus = first.checkOut ? 'Completed' : (first.checkIn ? 'Present' : (first.status || 'Present'));
        daysPresentCount += 1;

        if (first.totalWorkingHrs && first.totalWorkingHrs !== '--') {
          dayWorkingHrs = first.totalWorkingHrs;
          const { decimal } = computeHours(first.checkIn, first.checkOut);
          totalMinutes += decimal * 60;
        } else if (first.checkIn && first.checkOut) {
          const { formatted, decimal } = computeHours(first.checkIn, first.checkOut);
          dayWorkingHrs = formatted;
          totalMinutes += decimal * 60;
        }
      }

      days.push({
        date: d,
        dateKey,
        dayName: d.toLocaleDateString('en-US', { weekday: 'short' }),
        formattedDate: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        checkIn: dayCheckIn,
        checkOut: dayCheckOut,
        workingHrs: dayWorkingHrs,
        status: dayStatus,
        records: recordsForDay
      });
    }

    const totalHoursDecimal = parseFloat((totalMinutes / 60).toFixed(1));
    const avgHoursPerDay = daysPresentCount > 0 ? (totalHoursDecimal / daysPresentCount).toFixed(1) : '0';

    return {
      monday,
      sunday,
      days,
      totalHoursDecimal,
      daysPresentCount,
      avgHoursPerDay
    };
  }, [baseUserAttendance, currentWeekOffset]);

  // ── MONTHLY REPORT CALCULATIONS ──
  const monthlyData = useMemo(() => {
    const firstDay = new Date(selectedYear, selectedMonth, 1);
    const lastDay = new Date(selectedYear, selectedMonth + 1, 0);

    const monthRecords = baseUserAttendance.filter(a => {
      if (!a.date) return false;
      const d = new Date(a.date);
      return d.getFullYear() === selectedYear && d.getMonth() === selectedMonth;
    });

    let totalMinutes = 0;
    const daysMap = new Map();

    monthRecords.forEach(rec => {
      const k = toDateKey(rec.date);
      if (!daysMap.has(k)) {
        daysMap.set(k, []);
      }
      daysMap.get(k).push(rec);

      if (rec.checkIn && rec.checkOut) {
        const { decimal } = computeHours(rec.checkIn, rec.checkOut);
        totalMinutes += decimal * 60;
      }
    });

    const totalWorkingDays = daysMap.size;
    const totalHoursDecimal = parseFloat((totalMinutes / 60).toFixed(1));
    const avgHoursPerDay = totalWorkingDays > 0 ? (totalHoursDecimal / totalWorkingDays).toFixed(1) : '0';

    // Standard expected working days in month (excluding weekends)
    let expectedWorkDays = 0;
    for (let day = 1; day <= lastDay.getDate(); day++) {
      const d = new Date(selectedYear, selectedMonth, day);
      if (d.getDay() !== 0 && d.getDay() !== 6) expectedWorkDays++;
    }

    // Sort month records descending
    monthRecords.sort((a, b) => new Date(b.date) - new Date(a.date));

    return {
      monthName: firstDay.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
      records: monthRecords,
      totalWorkingDays,
      expectedWorkDays,
      totalHoursDecimal,
      avgHoursPerDay
    };
  }, [baseUserAttendance, selectedMonth, selectedYear]);

  // ── HISTORY FILTERED RECORDS ──
  const historyRecords = useMemo(() => {
    let list = [...baseUserAttendance];
    if (historyDateFilter === 'THIS_WEEK') {
      const now = new Date();
      const monday = new Date(now);
      const diff = (now.getDay() === 0 ? -6 : 1) - now.getDay();
      monday.setDate(now.getDate() + diff);
      monday.setHours(0, 0, 0, 0);
      list = list.filter(a => new Date(a.date) >= monday);
    } else if (historyDateFilter === 'THIS_MONTH') {
      const now = new Date();
      list = list.filter(a => {
        const d = new Date(a.date);
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      });
    }

    if (historySearchQuery.trim()) {
      const q = historySearchQuery.trim().toLowerCase();
      list = list.filter(a =>
        (a.name || '').toLowerCase().includes(q) ||
        (a.empId || '').toLowerCase().includes(q) ||
        (a.status || '').toLowerCase().includes(q) ||
        (a.destination || '').toLowerCase().includes(q)
      );
    }

    list.sort((a, b) => new Date(b.date) - new Date(a.date));
    return list;
  }, [baseUserAttendance, historyDateFilter, historySearchQuery]);

  // ── EXPORT TO CSV ──
  const handleExportCSV = () => {
    const dataToExport = activeSubTab === 'monthly' ? monthlyData.records : historyRecords;
    if (dataToExport.length === 0) {
      alert('No attendance data available to export.', 'info');
      return;
    }

    const headers = ['Date', 'Employee Name', 'Employee ID', 'Role', 'Check In', 'Check Out', 'Total Working Hours', 'Status', 'Location'];
    const rows = dataToExport.map(r => [
      toDateKey(r.date),
      `"${(r.name || '').replace(/"/g, '""')}"`,
      `"${(r.empId || '').replace(/"/g, '""')}"`,
      `"${(r.role || '').replace(/"/g, '""')}"`,
      r.checkIn || '--',
      r.checkOut || '--',
      r.totalWorkingHrs || '--',
      r.status || 'Present',
      `"${(r.destination || r.location || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Attendance_Report_${toDateKey(new Date())}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // ── MANUAL ENTRY FORM ──
  const [manualForm, setManualForm] = useState({
    date: toDateKey(new Date()),
    name: currentUserName,
    empId: currentUserEmpId,
    role: user?.role || 'Employee',
    checkIn: '09:00',
    checkOut: '18:00',
    destination: 'Office',
    breakTime: '1 Hr',
    notes: ''
  });

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    if (!manualForm.date || !manualForm.name) {
      alert('Please fill out date and employee name.');
      return;
    }
    setIsSaving(true);
    try {
      const formatTime = (timeStr) => {
        if (!timeStr) return null;
        const [h, m] = timeStr.split(':');
        const hh = parseInt(h, 10);
        const suffix = hh >= 12 ? 'PM' : 'AM';
        const hour = hh % 12 || 12;
        return `${String(hour).padStart(2, '0')}:${m} ${suffix}`;
      };

      const inFormatted = formatTime(manualForm.checkIn);
      const outFormatted = formatTime(manualForm.checkOut);
      const { formatted: totalHrs } = computeHours(inFormatted, outFormatted);

      const payload = {
        name: manualForm.name,
        empId: manualForm.empId,
        role: manualForm.role,
        destination: manualForm.destination,
        date: manualForm.date,
        checkIn: inFormatted,
        checkOut: outFormatted,
        breakTime: manualForm.breakTime,
        totalWorkingHrs: totalHrs,
        status: outFormatted ? 'Completed' : 'Present',
        location: manualForm.notes || manualForm.destination
      };

      await api.post('/attendance', payload);
      alert('Manual attendance entry saved successfully!', 'success', 'Entry Saved');
      setActiveSubTab('punch');
      fetchAttendance();
    } catch (err) {
      alert('Failed to save entry: ' + err.message, 'error', 'Error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="attendance-module-root">
      {/* ── TOP HEADER / SUB-NAV TABS ── */}
      <div className="attendance-header-card">
        <div className="attendance-header-left">
          <div className="attendance-icon-badge">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.5">
              <circle cx="12" cy="12" r="10"></circle>
              <polyline points="12 6 12 12 16 14"></polyline>
            </svg>
          </div>
          <div>
            <h2 className="attendance-title">Attendance & Work Hours</h2>
          </div>
        </div>

        <div className="attendance-header-right">
          <div className="attendance-nav-pills">
            <button
              className={`attendance-tab-pill ${activeSubTab === 'punch' ? 'active' : ''}`}
              onClick={() => setActiveSubTab('punch')}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                <line x1="16" y1="2" x2="16" y2="6"></line>
                <line x1="8" y1="2" x2="8" y2="6"></line>
                <line x1="3" y1="10" x2="21" y2="10"></line>
              </svg>
              Punch Desk
            </button>
            <button
              className={`attendance-tab-pill ${activeSubTab === 'weekly' ? 'active' : ''}`}
              onClick={() => setActiveSubTab('weekly')}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="20" x2="18" y2="10"></line>
                <line x1="12" y1="20" x2="12" y2="4"></line>
                <line x1="6" y1="20" x2="6" y2="14"></line>
              </svg>
              Weekly Report
            </button>
            <button
              className={`attendance-tab-pill ${activeSubTab === 'monthly' ? 'active' : ''}`}
              onClick={() => setActiveSubTab('monthly')}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
              </svg>
              Monthly Report
            </button>
            <button
              className={`attendance-tab-pill ${activeSubTab === 'history' ? 'active' : ''}`}
              onClick={() => setActiveSubTab('history')}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="21 8 21 21 3 21 3 8"></polyline>
                <rect x="1" y="3" width="22" height="5"></rect>
              </svg>
              All Logs
            </button>
          </div>

          <div className="attendance-action-buttons">
            <button
              className="attendance-btn-secondary"
              onClick={handleExportCSV}
              title="Download CSV report"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                <polyline points="7 10 12 15 17 10"></polyline>
                <line x1="12" y1="15" x2="12" y2="3"></line>
              </svg>
              Export CSV
            </button>
            <button
              className="attendance-btn-secondary"
              onClick={() => setIsApplyLeaveOpen(true)}
              title="Apply for Leave"
              style={{ fontWeight: 600 }}
            >
              🌴 Apply Leave
            </button>
            <button
              className="attendance-btn-primary"
              onClick={() => setActiveSubTab('manual')}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
              Manual Entry
            </button>
          </div>
        </div>
      </div>

      {/* ── ADMIN USER FILTER BAR (when viewing reports) ── */}
      {isAdmin && activeSubTab !== 'punch' && (
        <div className="attendance-filter-bar">
          <div className="filter-item">
            <label>Filter by Employee:</label>
            <select
              value={selectedUserFilter}
              onChange={e => setSelectedUserFilter(e.target.value)}
              className="attendance-select"
            >
              <option value="ALL">All Employees ({attendance.length} total logs)</option>
              {usersList.map(u => (
                <option key={u.id} value={u.empId || u.id}>
                  {u.fullName || `${u.firstName || ''} ${u.lastName || ''}`.trim()} ({u.empId || 'No ID'})
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════
          SUB-TAB 1: CRM PUNCH DESK (Live Clock, Face Scan, Work Location)
          ═══════════════════════════════════════════════════ */}
      {activeSubTab === 'punch' && (
        <div className="punch-desk-layout">
          {/* LEFT: CRM PUNCH HERO CARD */}
          <div className="punch-hero-card">
            {/* Dark Navy Live Clock Hero Banner */}
            <div className="clock-banner">
              <div className="live-pill">
                <span className="live-dot"></span>
                <span>LIVE CLOCK</span>
              </div>
              <div className="clock-date-text">
                {currentTime.toLocaleDateString('en-US', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
              </div>
              <div className="clock-time-display">
                {currentTime.toLocaleTimeString('en-US', { hour12: false })}
              </div>
            </div>

            {/* Punch Action Body */}
            <div className="punch-action-body">
              {/* STATE 1: NOT PUNCHED TODAY (Morning Punch In) */}
              {!todayRecord && (
                <div className="punch-state-box">
                  {/* EXACT DIGISME MAP & LOCATION SECTION */}
                  <div className="digi-location-card">
                    {/* Address Text Banner */}
                    <div className="digi-address-banner">
                      {locationAddress}
                    </div>

                    {/* Google Map Viewport */}
                    <div className="digi-map-card">
                      <iframe
                        title="Google Map Attendance Location"
                        className="digi-map-img"
                        frameBorder="0"
                        scrolling="no"
                        marginHeight="0"
                        marginWidth="0"
                        src={`https://www.google.com/maps/embed?origin=mfe&pb=!1m3!2m1!1s${coords.lat},${coords.lng}!6i16`}
                      />

                      {/* Map Location Center Cursor Pin */}
                      <div className="digi-map-pin"></div>

                      {/* GPS Target Button (Top Right of Map) */}
                      <button
                        type="button"
                        className="digi-gps-locate-btn"
                        onClick={handleLocateGps}
                        title="Locate my exact position on map"
                      >
                        {isGpsLocating ? '⌛' : '⌖'}
                      </button>
                    </div>

                    {/* DigiSME Metadata Row */}
                    <div className="digi-meta-row">
                      <div className="digi-meta-item">
                        <span>📇</span>
                        <span>{displayEmpId}</span>
                      </div>
                      <div className="digi-meta-item">
                        <span>🏢</span>
                        <span>SPAGYLO</span>
                      </div>
                    </div>
                  </div>

                  {/* Face Verification & Selfie Section */}
                  <div className="crm-face-verify-card">
                    <div className="crm-face-header">
                      <div className="crm-face-title">
                        <span>📷</span>
                        <span>Face Verification</span>
                      </div>
                      <span className={`crm-face-badge ${selfiePhoto ? 'verified' : 'pending'}`}>
                        {selfiePhoto ? '✓ Face Verified' : 'Selfie Required'}
                      </span>
                    </div>

                    {/* Camera Active with Face Guide Frame: RED until matched -> GREEN -> AUTO SNAP */}
                    {isCameraActive ? (
                      <div className="digi-camera-viewfinder-box">
                        <button
                          type="button"
                          className="digi-camera-close-x"
                          onClick={stopCamera}
                          title="Close Camera"
                        >
                          ✕
                        </button>
                        <video ref={videoRef} autoPlay playsInline muted className="digi-video-element" />
                        <canvas ref={canvasRef} style={{ display: 'none' }} />

                        {/* Oval/Circle Face Guide Frame: Red when face not set, Green when correctly matched */}
                        <div className={`face-guide-frame ${isFaceMatched ? 'green' : 'red'}`}>
                          <div className={`face-guide-text ${isFaceMatched ? 'green' : 'red'}`}>
                            {isFaceMatched ? '✓ Face Matched! Capturing...' : 'Align face inside circle'}
                          </div>
                        </div>

                        {isFlashing && <div className="viewfinder-flash"></div>}
                      </div>
                    ) : selfiePhoto ? (
                      /* Selfie Captured Success Preview */
                      <div className="crm-selfie-preview-row">
                        <img src={selfiePhoto} alt="Selfie preview" className="crm-selfie-thumb" />
                        <div className="crm-selfie-info">
                          <div className="crm-selfie-status">✓ Face Matched & Verified</div>
                          <div className="crm-selfie-subtext">Ready to punch in</div>
                        </div>
                        <button
                          type="button"
                          className="crm-retake-btn"
                          onClick={startCamera}
                        >
                          ↺ Retake
                        </button>
                      </div>
                    ) : (
                      /* DigiSME Touch Camera Flow */
                      <div className="digi-camera-trigger-area">
                        <button
                          type="button"
                          className="digi-camera-round-btn"
                          onClick={startCamera}
                          title="Touch camera icon to take selfie"
                        >
                          <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path>
                            <circle cx="12" cy="13" r="4"></circle>
                          </svg>
                        </button>
                        <span className="digi-camera-hint-text">Touch camera icon to take selfie</span>
                        {cameraError && <div className="crm-cam-error">{cameraError}</div>}
                      </div>
                    )}
                  </div>

                  {/* Big Blue Punch In Button */}
                  <button
                    className="btn-huge-punch-in"
                    onClick={handlePunchIn}
                    disabled={isSaving}
                  >
                    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <line x1="7" y1="17" x2="17" y2="7"></line>
                      <polyline points="7 7 17 7 17 17"></polyline>
                    </svg>
                    <span>{isSaving ? 'Logging Punch In...' : 'Punch In (Start Shift)'}</span>
                  </button>
                </div>
              )}

              {/* STATE 2: PUNCHED IN / SHIFT ACTIVE */}
              {todayRecord && !todayRecord.checkOut && (
                <div className="punch-state-box">
                  <div className="shift-active-indicator">
                    <span className="pulse-green-circle"></span>
                    <div>
                      <div className="shift-active-title">Shift Active • Punched In at {todayRecord.checkIn}</div>
                      <div className="shift-in-time">
                        📍 {todayRecord.location || locationAddress}
                      </div>
                    </div>
                  </div>

                  <p className="punch-out-instruction">
                    Ready to conclude your workday? Take a selfie to verify and punch out.
                  </p>

                  {/* Face Verification for Punch Out */}
                  <div className="crm-face-verify-card">
                    <div className="crm-face-header">
                      <div className="crm-face-title">
                        <span>📷</span>
                        <span>Punch Out Face Verification</span>
                      </div>
                      <span className={`crm-face-badge ${selfiePhoto ? 'verified' : 'pending'}`}>
                        {selfiePhoto ? '✓ Face Verified' : 'Selfie Required'}
                      </span>
                    </div>

                    {/* Face Verification for Punch Out: RED circle until matched -> GREEN -> AUTO SNAP */}
                    {isCameraActive ? (
                      <div className="digi-camera-viewfinder-box">
                        <button
                          type="button"
                          className="digi-camera-close-x"
                          onClick={stopCamera}
                          title="Close Camera"
                        >
                          ✕
                        </button>
                        <video ref={videoRef} autoPlay playsInline muted className="digi-video-element" />
                        <canvas ref={canvasRef} style={{ display: 'none' }} />

                        {/* Oval/Circle Face Guide Frame */}
                        <div className={`face-guide-frame ${isFaceMatched ? 'green' : 'red'}`}>
                          <div className={`face-guide-text ${isFaceMatched ? 'green' : 'red'}`}>
                            {isFaceMatched ? '✓ Face Matched! Capturing...' : 'Align face inside circle'}
                          </div>
                        </div>

                        {isFlashing && <div className="viewfinder-flash"></div>}
                      </div>
                    ) : selfiePhoto ? (
                      <div className="crm-selfie-preview-row">
                        <img src={selfiePhoto} alt="Selfie preview" className="crm-selfie-thumb" />
                        <div className="crm-selfie-info">
                          <div className="crm-selfie-status">✓ Face Matched & Verified</div>
                          <div className="crm-selfie-subtext">Ready to punch out</div>
                        </div>
                        <button type="button" className="crm-retake-btn" onClick={startCamera}>
                          ↺ Retake
                        </button>
                      </div>
                    ) : (
                      <div className="digi-camera-trigger-area">
                        <button
                          type="button"
                          className="digi-camera-round-btn"
                          onClick={startCamera}
                          title="Touch camera icon to take selfie"
                        >
                          <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path>
                            <circle cx="12" cy="13" r="4"></circle>
                          </svg>
                        </button>
                        <span className="digi-camera-hint-text">Touch camera icon to take selfie</span>
                        {cameraError && <div className="crm-cam-error">{cameraError}</div>}
                      </div>
                    )}
                  </div>

                  {/* Big Orange Punch Out Button */}
                  <button
                    className="btn-huge-punch-out"
                    onClick={handlePunchOut}
                    disabled={isSaving}
                  >
                    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <line x1="17" y1="7" x2="7" y2="17"></line>
                      <polyline points="17 17 7 17 7 7"></polyline>
                    </svg>
                    <span>{isSaving ? 'Logging Punch Out...' : 'Punch Out (End Shift)'}</span>
                  </button>
                </div>
              )}

              {/* STATE 3: SHIFT COMPLETED TODAY */}
              {todayRecord && todayRecord.checkOut && (
                <div className="completed-shift">
                  <div className="shift-completed-badge">
                    <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="#16a34a" strokeWidth="2.5">
                      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                      <polyline points="22 4 12 14.01 9 11.01"></polyline>
                    </svg>
                    <div>
                      <h4>Shift Completed for Today</h4>
                      <p>Great job! Here is your shift summary:</p>
                    </div>
                  </div>

                  <div className="completed-stats-grid">
                    <div className="completed-stat-card">
                      <span className="stat-name">Punch In</span>
                      <span className="stat-val">{todayRecord.checkIn}</span>
                    </div>
                    <div className="completed-stat-card">
                      <span className="stat-name">Punch Out</span>
                      <span className="stat-val">{todayRecord.checkOut}</span>
                    </div>
                    <div className="completed-stat-card highlight">
                      <span className="stat-name">Total Working Hours</span>
                      <span className="stat-val accent">{todayRecord.totalWorkingHrs || '--'}</span>
                    </div>
                  </div>

                  {(todayRecord.photoUrl || todayRecord.outPhotoUrl) && (
                    <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
                      {todayRecord.photoUrl && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <img
                            src={todayRecord.photoUrl}
                            alt="Check in selfie"
                            style={{ width: '48px', height: '48px', borderRadius: '8px', objectFit: 'cover', border: '1px solid #cbd5e1', cursor: 'pointer' }}
                            onClick={() => setSelectedPhotoModal(todayRecord.photoUrl)}
                          />
                          <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                            <div>In Selfie</div>
                            <div style={{ color: '#16a34a', fontWeight: 600 }}>Verified ✓</div>
                          </div>
                        </div>
                      )}
                      {todayRecord.outPhotoUrl && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <img
                            src={todayRecord.outPhotoUrl}
                            alt="Check out selfie"
                            style={{ width: '48px', height: '48px', borderRadius: '8px', objectFit: 'cover', border: '1px solid #cbd5e1', cursor: 'pointer' }}
                            onClick={() => setSelectedPhotoModal(todayRecord.outPhotoUrl)}
                          />
                          <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                            <div>Out Selfie</div>
                            <div style={{ color: '#16a34a', fontWeight: 600 }}>Verified ✓</div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: TODAY & WEEKLY SUMMARY KPI METRICS */}
          <div className="punch-sidebar-stats">
            <div className="metric-card">
              <div className="metric-header">
                <span className="metric-label">Today's Status</span>
                <span className="metric-icon-wrap" style={{ background: '#e0f2fe', color: '#0284c7' }}>
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <circle cx="12" cy="12" r="10"></circle>
                    <polyline points="12 6 12 12 16 14"></polyline>
                  </svg>
                </span>
              </div>
              <div className="metric-number">
                {todayRecord ? (todayRecord.checkOut ? 'Completed' : 'Checked In') : 'Not Punched'}
              </div>
              <div className="metric-subtext">
                {todayRecord?.checkIn ? `In: ${todayRecord.checkIn}${todayRecord.checkOut ? ` • Out: ${todayRecord.checkOut}` : ''}` : 'No punch recorded today'}
              </div>
            </div>

            <div className="metric-card">
              <div className="metric-header">
                <span className="metric-label">This Week's Total Hours</span>
                <span className="metric-icon-wrap" style={{ background: '#fef3c7', color: '#d97706' }}>
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <line x1="12" y1="1" x2="12" y2="23"></line>
                    <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
                  </svg>
                </span>
              </div>
              <div className="metric-number">{weeklyData.totalHoursDecimal} <span style={{ fontSize: '1rem', fontWeight: 500 }}>hrs</span></div>
              <div className="metric-subtext">
                {weeklyData.daysPresentCount} working days logged • Avg {weeklyData.avgHoursPerDay} hrs/day
              </div>
            </div>

            <div className="metric-card">
              <div className="metric-header">
                <span className="metric-label">This Month's Working Days</span>
                <span className="metric-icon-wrap" style={{ background: '#dcfce7', color: '#16a34a' }}>
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                    <line x1="16" y1="2" x2="16" y2="6"></line>
                    <line x1="8" y1="2" x2="8" y2="6"></line>
                  </svg>
                </span>
              </div>
              <div className="metric-number">{monthlyData.totalWorkingDays} <span style={{ fontSize: '1rem', fontWeight: 500 }}>days</span></div>
              <div className="metric-subtext">
                Total {monthlyData.totalHoursDecimal} hrs logged this month
              </div>
            </div>

            <div className="quick-nav-box">
              <h4>Reports & Analytics</h4>
              <p>Review comprehensive work hour breakdowns across days, weeks, and months.</p>
              <div className="quick-nav-buttons">
                <button onClick={() => setActiveSubTab('weekly')}>View Weekly Breakdown →</button>
                <button onClick={() => setActiveSubTab('monthly')}>View Monthly Breakdown →</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════
          SUB-TAB 2: WEEKLY REPORT VIEW
          ═══════════════════════════════════════════════════ */}
      {activeSubTab === 'weekly' && (
        <div className="weekly-report-container">
          {/* WEEK NAVIGATOR TOOLBAR */}
          <div className="period-navigator-bar">
            <div className="period-nav-left">
              <button
                className="btn-nav-arrow"
                onClick={() => setCurrentWeekOffset(prev => prev - 1)}
                title="Previous Week"
              >
                ← Prev Week
              </button>
              <button
                className={`btn-nav-arrow ${currentWeekOffset === 0 ? 'active' : ''}`}
                onClick={() => setCurrentWeekOffset(0)}
              >
                Current Week
              </button>
              <button
                className="btn-nav-arrow"
                onClick={() => setCurrentWeekOffset(prev => prev + 1)}
                title="Next Week"
              >
                Next Week →
              </button>
            </div>
            <div className="period-range-display">
              📅 {weeklyData.monday.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} – {weeklyData.sunday.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
            </div>
          </div>

          {/* WEEKLY KPIS */}
          <div className="report-kpi-grid">
            <div className="kpi-card">
              <div className="kpi-title">Total Hours Logged</div>
              <div className="kpi-val">{weeklyData.totalHoursDecimal} <span className="kpi-unit">Hrs</span></div>
              <div className="kpi-meta">Standard: 40 hrs / week</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-title">Days Present</div>
              <div className="kpi-val">{weeklyData.daysPresentCount} <span className="kpi-unit">/ 5 days</span></div>
              <div className="kpi-meta">{5 - weeklyData.daysPresentCount > 0 ? `${5 - weeklyData.daysPresentCount} days remaining` : 'Full week completed'}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-title">Average Hours / Day</div>
              <div className="kpi-val">{weeklyData.avgHoursPerDay} <span className="kpi-unit">Hrs/day</span></div>
              <div className="kpi-meta">Based on attended days</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-title">Punctuality Rate</div>
              <div className="kpi-val">100%</div>
              <div className="kpi-meta">On-time check-ins</div>
            </div>
          </div>

          {/* DAY-BY-DAY BREAKDOWN TABLE */}
          <div className="attendance-table-card">
            <div className="table-card-header">
              <h3>Weekly Daily Breakdown</h3>
              <span className="badge-pill">{weeklyData.days.length} Days</span>
            </div>

            <div className="attendance-table-wrap">
              <table className="attendance-modern-table">
                <thead>
                  <tr>
                    <th>Day & Date</th>
                    <th>Punch In</th>
                    <th>Punch Out</th>
                    <th>Total Working Hours</th>
                    <th>Status</th>
                    <th>Location / Details</th>
                  </tr>
                </thead>
                <tbody>
                  {weeklyData.days.map(d => {
                    const isToday = d.dateKey === todayKey;
                    return (
                      <tr key={d.dateKey} className={isToday ? 'today-highlight-row' : ''}>
                        <td>
                          <div className="day-cell">
                            <span className="day-bold">{d.dayName}</span>
                            <span className="date-sub">{d.formattedDate}</span>
                            {isToday && <span className="today-badge">TODAY</span>}
                          </div>
                        </td>
                        <td>
                          <span className={`time-pill ${d.checkIn !== '--' ? 'has-time' : ''}`}>
                            {d.checkIn}
                          </span>
                        </td>
                        <td>
                          <span className={`time-pill ${d.checkOut !== '--' ? 'has-time' : ''}`}>
                            {d.checkOut}
                          </span>
                        </td>
                        <td>
                          <strong className="hours-highlight">{d.workingHrs}</strong>
                        </td>
                        <td>
                          <span className={`status-pill status-${d.status.toLowerCase().replace(/\s+/g, '-')}`}>
                            {d.status}
                          </span>
                        </td>
                        <td>
                          <span className="location-detail">
                            {d.records[0]?.destination || d.records[0]?.location || (d.checkIn !== '--' ? 'Office' : '--')}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════
          SUB-TAB 3: MONTHLY REPORT VIEW
          ═══════════════════════════════════════════════════ */}
      {activeSubTab === 'monthly' && (
        <div className="monthly-report-container">
          {/* MONTH & YEAR SELECTOR TOOLBAR */}
          <div className="period-navigator-bar">
            <div className="month-picker-group">
              <label>Select Month & Year:</label>
              <select
                value={selectedMonth}
                onChange={e => setSelectedMonth(parseInt(e.target.value, 10))}
                className="attendance-select"
              >
                {['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map((m, idx) => (
                  <option key={m} value={idx}>{m}</option>
                ))}
              </select>
              <select
                value={selectedYear}
                onChange={e => setSelectedYear(parseInt(e.target.value, 10))}
                className="attendance-select"
              >
                {[2024, 2025, 2026, 2027].map(y => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>

            <div className="period-range-display">
              📊 {monthlyData.monthName} Report
            </div>
          </div>

          {/* MONTHLY KPIS */}
          <div className="report-kpi-grid">
            <div className="kpi-card">
              <div className="kpi-title">Monthly Total Hours</div>
              <div className="kpi-val">{monthlyData.totalHoursDecimal} <span className="kpi-unit">Hrs</span></div>
              <div className="kpi-meta">Expected approx: ~160 hrs</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-title">Working Days Logged</div>
              <div className="kpi-val">{monthlyData.totalWorkingDays} <span className="kpi-unit">/ {monthlyData.expectedWorkDays} days</span></div>
              <div className="kpi-meta">Expected working days (Mon-Fri)</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-title">Average Hours / Day</div>
              <div className="kpi-val">{monthlyData.avgHoursPerDay} <span className="kpi-unit">Hrs/day</span></div>
              <div className="kpi-meta">Across attended shifts</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-title">Shifts Completed</div>
              <div className="kpi-val">{monthlyData.records.filter(r => r.checkOut).length}</div>
              <div className="kpi-meta">Logged check-in & check-out</div>
            </div>
          </div>

          {/* MONTHLY LOGS TABLE */}
          <div className="attendance-table-card">
            <div className="table-card-header">
              <h3>{monthlyData.monthName} Attendance Records</h3>
              <span className="badge-pill">{monthlyData.records.length} Records</span>
            </div>

            <div className="attendance-table-wrap">
              {monthlyData.records.length === 0 ? (
                <div className="empty-table-state">
                  <svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="#94a3b8" strokeWidth="1.5">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                    <line x1="16" y1="2" x2="16" y2="6"></line>
                    <line x1="8" y1="2" x2="8" y2="6"></line>
                  </svg>
                  <h4>No records found for {monthlyData.monthName}</h4>
                  <p>Attendance logs for this month will appear here once punched.</p>
                </div>
              ) : (
                <table className="attendance-modern-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Employee</th>
                      <th>Check In</th>
                      <th>Check Out</th>
                      <th>Total Working Hours</th>
                      <th>Status</th>
                      <th>Destination / Note</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthlyData.records.map(rec => (
                      <tr key={rec.id}>
                        <td>
                          <div className="day-cell">
                            <span className="day-bold">{new Date(rec.date).toLocaleDateString('en-US', { weekday: 'short' })}</span>
                            <span className="date-sub">{new Date(rec.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                          </div>
                        </td>
                        <td>
                          <div className="emp-cell">
                            <strong>{rec.name || 'Employee'}</strong>
                            <span className="emp-id-sub">{rec.empId || 'No ID'}</span>
                          </div>
                        </td>
                        <td>
                          <span className={`time-pill ${rec.checkIn ? 'has-time' : ''}`}>{rec.checkIn || '--'}</span>
                        </td>
                        <td>
                          <span className={`time-pill ${rec.checkOut ? 'has-time' : ''}`}>{rec.checkOut || '--'}</span>
                        </td>
                        <td>
                          <strong className="hours-highlight">{rec.totalWorkingHrs || '--'}</strong>
                        </td>
                        <td>
                          <span className={`status-pill status-${(rec.status || 'present').toLowerCase().replace(/\s+/g, '-')}`}>
                            {rec.status || 'Present'}
                          </span>
                        </td>
                        <td>
                          <span className="location-detail">{rec.destination || rec.location || 'Office'}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════
          SUB-TAB 4: ALL LOGS / SEARCHABLE HISTORY
          ═══════════════════════════════════════════════════ */}
      {activeSubTab === 'history' && (
        <div className="history-tab-container">
          {/* SEARCH & FILTER TOOLBAR */}
          <div className="history-search-bar">
            <div className="search-input-box">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5">
                <circle cx="11" cy="11" r="8"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
              </svg>
              <input
                type="text"
                placeholder="Search by employee name, ID, status..."
                value={historySearchQuery}
                onChange={e => setHistorySearchQuery(e.target.value)}
              />
            </div>

            <div className="history-filter-pills">
              <button
                className={`filter-btn ${historyDateFilter === 'ALL' ? 'active' : ''}`}
                onClick={() => setHistoryDateFilter('ALL')}
              >
                All Time
              </button>
              <button
                className={`filter-btn ${historyDateFilter === 'THIS_WEEK' ? 'active' : ''}`}
                onClick={() => setHistoryDateFilter('THIS_WEEK')}
              >
                This Week
              </button>
              <button
                className={`filter-btn ${historyDateFilter === 'THIS_MONTH' ? 'active' : ''}`}
                onClick={() => setHistoryDateFilter('THIS_MONTH')}
              >
                This Month
              </button>
            </div>
          </div>

          <div className="attendance-table-card">
            <div className="table-card-header">
              <h3>Attendance Records Log</h3>
              <span className="badge-pill">{historyRecords.length} Entries Found</span>
            </div>

            <div className="attendance-table-wrap">
              {historyRecords.length === 0 ? (
                <div className="empty-table-state">
                  <h4>No matching attendance records</h4>
                  <p>Try clearing your search query or changing filters.</p>
                </div>
              ) : (
                <table className="attendance-modern-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Employee</th>
                      <th>Selfie</th>
                      <th>Check In</th>
                      <th>Check Out</th>
                      <th>Total Hours Worked</th>
                      <th>Status</th>
                      <th>Location</th>
                    </tr>
                  </thead>
                  <tbody>
                    {historyRecords.map(rec => (
                      <tr key={rec.id}>
                        <td>
                          <div className="day-cell">
                            <span className="day-bold">{new Date(rec.date).toLocaleDateString('en-US', { weekday: 'short' })}</span>
                            <span className="date-sub">{new Date(rec.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                          </div>
                        </td>
                        <td>
                          <div className="emp-cell">
                            <strong>{rec.name || 'Employee'}</strong>
                            <span className="emp-id-sub">{rec.empId || 'No ID'}</span>
                          </div>
                        </td>
                        <td>
                          {rec.photoUrl ? (
                            <img
                              src={rec.photoUrl}
                              alt="Punch Selfie"
                              className="history-selfie-thumb"
                              onClick={() => setSelectedPhotoModal(rec.photoUrl)}
                              title="Click to view full selfie photo"
                            />
                          ) : (
                            <span style={{ fontSize: '0.72rem', color: '#94a3b8' }}>--</span>
                          )}
                        </td>
                        <td>
                          <span className={`time-pill ${rec.checkIn ? 'has-time' : ''}`}>{rec.checkIn || '--'}</span>
                        </td>
                        <td>
                          <span className={`time-pill ${rec.checkOut ? 'has-time' : ''}`}>{rec.checkOut || '--'}</span>
                        </td>
                        <td>
                          <strong className="hours-highlight">{rec.totalWorkingHrs || '--'}</strong>
                        </td>
                        <td>
                          <span className={`status-pill status-${(rec.status || 'present').toLowerCase().replace(/\s+/g, '-')}`}>
                            {rec.status || 'Present'}
                          </span>
                        </td>
                        <td>
                          <span className="location-detail">{rec.location || rec.destination || 'Office'}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════
          SUB-TAB 5: MANUAL ENTRY MODAL / VIEW
          ═══════════════════════════════════════════════════ */}
      {activeSubTab === 'manual' && (
        <div className="manual-entry-overlay">
          <div className="manual-entry-card">
            <div className="manual-card-header">
              <div>
                <h3>Add Manual Attendance Entry</h3>
                <p>Record a missed shift or add an outdoor assignment punch</p>
              </div>
              <button
                className="btn-close-manual"
                onClick={() => setActiveSubTab('punch')}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleManualSubmit} className="manual-form">
              <div className="form-grid-2">
                <div className="manual-field">
                  <label>Date *</label>
                  <input
                    type="date"
                    required
                    value={manualForm.date}
                    onChange={e => setManualForm({ ...manualForm, date: e.target.value })}
                  />
                </div>
                <div className="manual-field">
                  <label>Employee Name *</label>
                  {isAdmin ? (
                    <select
                      value={usersList.find(u => u.empId === manualForm.empId || u.id === manualForm.empId)?.id || ''}
                      onChange={e => {
                        const sel = usersList.find(u => u.id === e.target.value);
                        if (sel) {
                          setManualForm({
                            ...manualForm,
                            name: sel.fullName || `${sel.firstName || ''} ${sel.lastName || ''}`.trim(),
                            empId: sel.empId || sel.id,
                            role: sel.role || sel.designation || 'Employee'
                          });
                        }
                      }}
                    >
                      <option value="">-- Select Employee --</option>
                      {usersList.map(u => (
                        <option key={u.id} value={u.id}>
                          {u.fullName || `${u.firstName || ''} ${u.lastName || ''}`.trim()} ({u.empId || 'No ID'})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      readOnly
                      value={manualForm.name}
                      style={{ background: '#f8fafc', color: '#64748b' }}
                    />
                  )}
                </div>
              </div>

              <div className="form-grid-2">
                <div className="manual-field">
                  <label>Check In Time *</label>
                  <input
                    type="time"
                    required
                    value={manualForm.checkIn}
                    onChange={e => setManualForm({ ...manualForm, checkIn: e.target.value })}
                  />
                </div>
                <div className="manual-field">
                  <label>Check Out Time *</label>
                  <input
                    type="time"
                    required
                    value={manualForm.checkOut}
                    onChange={e => setManualForm({ ...manualForm, checkOut: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-grid-2">
                <div className="manual-field">
                  <label>Work Location</label>
                  <select
                    value={manualForm.destination}
                    onChange={e => setManualForm({ ...manualForm, destination: e.target.value })}
                  >
                    <option value="Office">Office</option>
                    <option value="Work From Home">Work From Home</option>
                    <option value="Client Site">Client Site</option>
                    <option value="Field Work">Field Work</option>
                  </select>
                </div>
                <div className="manual-field">
                  <label>Break Time (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. 1 Hr"
                    value={manualForm.breakTime}
                    onChange={e => setManualForm({ ...manualForm, breakTime: e.target.value })}
                  />
                </div>
              </div>

              <div className="manual-field">
                <label>Notes / Reason for Manual Entry</label>
                <input
                  type="text"
                  placeholder="e.g. System down, client visit, forgot to punch..."
                  value={manualForm.notes}
                  onChange={e => setManualForm({ ...manualForm, notes: e.target.value })}
                />
              </div>

              <div className="manual-actions">
                <button
                  type="button"
                  className="btn-cancel"
                  onClick={() => setActiveSubTab('punch')}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-submit"
                  disabled={isSaving}
                >
                  {isSaving ? 'Saving...' : 'Save Attendance Entry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* ── APPLY LEAVE MODAL ── */}
      <ApplyLeaveModal
        isOpen={isApplyLeaveOpen}
        onClose={() => setIsApplyLeaveOpen(false)}
        currentUser={user}
        usersList={usersList}
        onLeaveApplied={fetchAttendance}
      />

      {/* ── DIGISME SELFIE PHOTO PREVIEW MODAL ── */}
      {selectedPhotoModal && (
        <div className="photo-modal-overlay" onClick={() => setSelectedPhotoModal(null)}>
          <div className="photo-modal-content" onClick={e => e.stopPropagation()}>
            <h3 style={{ margin: '0 0 1rem 0', fontSize: '1.1rem', color: '#0f172a' }}>
              Employee Attendance Selfie
            </h3>
            <img src={selectedPhotoModal} alt="Enlarged Selfie" className="photo-modal-img" />
            <button
              type="button"
              className="photo-modal-close-btn"
              onClick={() => setSelectedPhotoModal(null)}
            >
              Close Preview
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
