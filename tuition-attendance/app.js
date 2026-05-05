document.addEventListener('DOMContentLoaded', () => {
    // State management
    let students = JSON.parse(localStorage.getItem('akStudents')) || [];
    let attendanceData = JSON.parse(localStorage.getItem('akAttendance')) || {};
    let teacherProfile = JSON.parse(localStorage.getItem('akTeacherProfile')) || {
        tuitionName: 'AK TUETION',
        teacherName: '',
        notes: '',
        username: 'admin',
        password: 'admin',
        dueDate: 10
    };

    // Ensure old profiles have credentials
    if (!teacherProfile.username || !teacherProfile.password) {
        teacherProfile.username = teacherProfile.username || 'admin';
        teacherProfile.password = teacherProfile.password || 'admin';
        teacherProfile.dueDate = teacherProfile.dueDate || 10;
        localStorage.setItem('akTeacherProfile', JSON.stringify(teacherProfile));
    }
    
    const currentMonthStr = new Date().toISOString().substring(0, 7);

    // Ensure old students have a payment structure (if any exist)
    students.forEach(s => {
        if (!s.payments) {
            s.payments = {};
            if (s.paymentStatus === 'paid') {
                s.payments[currentMonthStr] = 'paid';
            }
            delete s.paymentStatus;
        }
    });
    
    // DOM Elements
    const appTitleDisplay = document.getElementById('appTitleDisplay');
    const footerTitleDisplay = document.getElementById('footerTitleDisplay');
    const datePicker = document.getElementById('datePicker');
    const totalStudentsEl = document.getElementById('totalStudents');
    const presentCountEl = document.getElementById('presentCount');
    const attendanceList = document.getElementById('attendanceList');
    
    // Manage Students DOM
    const manageStudentList = document.getElementById('manageStudentList');
    const addStudentForm = document.getElementById('addStudentForm');
    const newStudentNameInput = document.getElementById('newStudentName');
    const searchStudentInput = document.getElementById('searchStudentInput');
    
    // History DOM
    const historyDatePicker = document.getElementById('historyDatePicker');
    const historyList = document.getElementById('historyList');

    // Payments DOM
    const paymentMonthPicker = document.getElementById('paymentMonthPicker');
    const paymentList = document.getElementById('paymentList');
    const paidCountEl = document.getElementById('paidCount');

    // Face Scanner DOM
    const faceScanTab = document.getElementById('faceScanTab');
    const webcam = document.getElementById('webcam');
    const overlay = document.getElementById('overlay');
    const scannerOverlay = document.querySelector('#faceScanTab .scanner-overlay');
    const scanStatus = document.getElementById('scanStatus');
    const startScannerBtn = document.getElementById('startScannerBtn');
    const modelLoadingMsg = document.getElementById('modelLoadingMsg');

    // Register Face Modal DOM
    const faceModal = document.getElementById('faceModal');
    const registerWebcam = document.getElementById('registerWebcam');
    const registerStudentName = document.getElementById('registerStudentName');
    const captureFaceBtn = document.getElementById('captureFaceBtn');
    const registerStatus = document.getElementById('registerStatus');
    const closeModalBtn = document.querySelector('#faceModal .close-modal');

    // Profile Modal DOM
    const profileModal = document.getElementById('profileModal');
    const closeProfileModalBtn = document.querySelector('.close-profile-modal');
    const profileForm = document.getElementById('profileForm');
    
    const profileStudentId = document.getElementById('profileStudentId');
    const profileName = document.getElementById('profileName');
    const profileClass = document.getElementById('profileClass');
    const profileFather = document.getElementById('profileFather');
    const profilePhone = document.getElementById('profilePhone');
    const profileSchool = document.getElementById('profileSchool');
    const profileFee = document.getElementById('profileFee');
    const profileAvatar = document.getElementById('profileAvatar');
    const profileNameDisplay = document.getElementById('profileNameDisplay');
    const profilePresent = document.getElementById('profilePresent');
    const profileAbsent = document.getElementById('profileAbsent');
    const profileHomework = document.getElementById('profileHomework');
    const profileHomeworkPic = document.getElementById('profileHomeworkPic');
    const homeworkPreview = document.getElementById('homeworkPreview');
    const captureHomeworkBtn = document.getElementById('captureHomeworkBtn');
    const homeworkVideo = document.getElementById('homeworkVideo');
    const homeworkVideoContainer = document.getElementById('homeworkVideoContainer');
    const startHomeworkCamBtn = document.getElementById('startHomeworkCamBtn');

    // Teacher Modal DOM
    const teacherProfileBtn = document.getElementById('teacherProfileBtn');
    const teacherModal = document.getElementById('teacherModal');
    const closeTeacherModalBtn = document.querySelector('.close-teacher-modal');
    const teacherForm = document.getElementById('teacherForm');
    const teacherTuitionName = document.getElementById('teacherTuitionName');
    const teacherName = document.getElementById('teacherName');
    const teacherNotes = document.getElementById('teacherNotes');
    const teacherUsername = document.getElementById('teacherUsername');
    const teacherPassword = document.getElementById('teacherPassword');
    const teacherDueDate = document.getElementById('teacherDueDate');

    // Login DOM
    const loginPage = document.getElementById('loginPage');
    const app = document.getElementById('app');
    const loginForm = document.getElementById('loginForm');
    const loginUsernameInput = document.getElementById('loginUsername');
    const loginPasswordInput = document.getElementById('loginPassword');
    const loginError = document.getElementById('loginError');
    const loginAppTitle = document.getElementById('loginAppTitle');
    const markAllPresentBtn = document.getElementById('markAllPresentBtn');

    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    // Initialize Dates
    const today = new Date().toISOString().split('T')[0];
    datePicker.value = today;
    historyDatePicker.value = today;
    
    let currentDate = today;
    let historyDate = today;
    
    // Payment Month
    paymentMonthPicker.value = currentMonthStr;
    let currentPaymentMonth = currentMonthStr;

    // Face API State
    let modelsLoaded = false;
    let faceMatcher = null;
    let scanInterval = null;
    let currentRegisterStudentId = null;
    let isVideoPlaying = false;

    // Event Listeners
    datePicker.addEventListener('change', (e) => {
        currentDate = e.target.value;
        renderAttendanceList();
        updateStats();
    });

    historyDatePicker.addEventListener('change', (e) => {
        historyDate = e.target.value;
        renderHistoryList();
    });

    paymentMonthPicker.addEventListener('change', (e) => {
        currentPaymentMonth = e.target.value;
        renderPaymentList();
        updateStats();
    });

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            tabBtns.forEach(b => b.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));
            
            btn.classList.add('active');
            document.getElementById(`${btn.dataset.tab}Tab`).classList.add('active');

            // Stop streams if switching away from face tabs
            if (btn.dataset.tab !== 'faceScan') stopScanner();
        });
    });

    addStudentForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = newStudentNameInput.value.trim();
        if (name) {
            students.push({ id: Date.now().toString(), name: name, faceDescriptor: null, profilePic: null, payments: {} });
            saveData();
            newStudentNameInput.value = '';
            renderAll();
        }
    });

    closeModalBtn.addEventListener('click', closeFaceModal);
    if(closeProfileModalBtn) closeProfileModalBtn.addEventListener('click', closeProfileModal);

    if(searchStudentInput) {
        searchStudentInput.addEventListener('input', (e) => {
            renderManageList(e.target.value);
        });
    }

    if(teacherProfileBtn) {
        teacherProfileBtn.addEventListener('click', () => {
            teacherTuitionName.value = teacherProfile.tuitionName;
            teacherName.value = teacherProfile.teacherName;
            teacherNotes.value = teacherProfile.notes;
            teacherUsername.value = teacherProfile.username;
            teacherPassword.value = teacherProfile.password;
            teacherDueDate.value = teacherProfile.dueDate || '';
            teacherModal.classList.add('active');
        });
    }

    if(closeTeacherModalBtn) {
        closeTeacherModalBtn.addEventListener('click', () => {
            teacherModal.classList.remove('active');
        });
    }

    if(teacherForm) {
        teacherForm.addEventListener('submit', (e) => {
            e.preventDefault();
            teacherProfile.tuitionName = teacherTuitionName.value || 'AK TUETION';
            teacherProfile.teacherName = teacherName.value;
            teacherProfile.notes = teacherNotes.value;
            teacherProfile.username = teacherUsername.value || 'admin';
            teacherProfile.password = teacherPassword.value || 'admin';
            teacherProfile.dueDate = parseInt(teacherDueDate.value) || 10;
            localStorage.setItem('akTeacherProfile', JSON.stringify(teacherProfile));
            updateTuitionName();
            teacherModal.classList.remove('active');
        });
    }

    // Login Logic
    if(loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const user = loginUsernameInput.value;
            const pass = loginPasswordInput.value;

            if (user === teacherProfile.username && pass === teacherProfile.password) {
                loginPage.style.display = 'none';
                app.style.display = 'flex';
                sessionStorage.setItem('akLoggedIn', 'true');
            } else {
                loginError.style.display = 'block';
                setTimeout(() => { loginError.style.display = 'none'; }, 3000);
            }
        });
    }

    // Auto Login Check
    if (sessionStorage.getItem('akLoggedIn') === 'true') {
        loginPage.style.display = 'none';
        app.style.display = 'flex';
    }

    if(markAllPresentBtn) {
        markAllPresentBtn.addEventListener('click', () => {
            if(students.length === 0) return;
            students.forEach(student => {
                const dayData = attendanceData[currentDate] || {};
                const record = dayData[student.id];
                const currentStatus = record ? (typeof record === 'string' ? record : record.status) : null;
                
                if (currentStatus !== 'present') {
                    markAttendance(student.id, 'present');
                }
            });
            renderAll();
        });
    }

    // Core Functions
    function updateTuitionName() {
        document.title = teacherProfile.tuitionName;
        if(appTitleDisplay) appTitleDisplay.textContent = teacherProfile.tuitionName;
        if(footerTitleDisplay) footerTitleDisplay.textContent = teacherProfile.tuitionName;
        if(loginAppTitle) loginAppTitle.textContent = teacherProfile.tuitionName;
    }
    
    // Initialize Tuition Name
    updateTuitionName();

    function getInitials(name) {
        return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
    }

    function getAvatarHTML(student, extraStyle = '') {
        if (student.profilePic) {
            return `<img src="${student.profilePic}" class="avatar" style="object-fit: cover; ${extraStyle}" alt="${student.name}">`;
        }
        return `<div class="avatar" style="${extraStyle}">${getInitials(student.name)}</div>`;
    }

    function formatTime(dateObj) {
        return dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    }

    function saveData() {
        localStorage.setItem('akStudents', JSON.stringify(students));
        localStorage.setItem('akAttendance', JSON.stringify(attendanceData));
        updateStats();
    }

    function markAttendance(studentId, status, dailyPic = null) {
        if (!attendanceData[currentDate]) attendanceData[currentDate] = {};
        
        if (typeof attendanceData[currentDate][studentId] === 'string') {
             attendanceData[currentDate][studentId] = { status: attendanceData[currentDate][studentId], time: '' };
        }

        const currentRecord = attendanceData[currentDate][studentId];
        
        if (currentRecord && currentRecord.status === status) {
            delete attendanceData[currentDate][studentId]; // Unmark
        } else {
            attendanceData[currentDate][studentId] = {
                status: status,
                time: formatTime(new Date()),
                photo: dailyPic
            };
        }
        
        saveData();
        renderAttendanceList();
        renderHistoryList();
    }

    function deleteStudent(studentId) {
        if (confirm('Are you sure you want to remove this student?')) {
            students = students.filter(s => s.id !== studentId);
            saveData();
            renderAll();
        }
    }

    function togglePayment(studentId) {
        const student = students.find(s => s.id === studentId);
        if (student) {
            const currentStatus = student.payments[currentPaymentMonth] || 'unpaid';
            student.payments[currentPaymentMonth] = currentStatus === 'paid' ? 'unpaid' : 'paid';
            saveData();
            renderPaymentList();
        }
    }

    // --- Face Recognition Logic --- //
    const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model/';

    async function loadModels() {
        if (modelsLoaded) return;
        modelLoadingMsg.style.display = 'block';
        try {
            await Promise.all([
                faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL),
                faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
                faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL)
            ]);
            modelsLoaded = true;
            modelLoadingMsg.style.display = 'none';
        } catch (error) {
            console.error("Error loading models:", error);
            scanStatus.textContent = "Error loading AI models. Check internet connection.";
            scanStatus.className = "scan-status error";
        }
    }

    function createFaceMatcher() {
        const labeledDescriptors = [];
        students.forEach(student => {
            if (student.faceDescriptor) {
                const descriptor = new Float32Array(student.faceDescriptor);
                labeledDescriptors.push(new faceapi.LabeledFaceDescriptors(student.id, [descriptor]));
            }
        });
        
        if (labeledDescriptors.length === 0) return null;
        return new faceapi.FaceMatcher(labeledDescriptors, 0.55);
    }

    async function startCamera(videoElement) {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
            videoElement.srcObject = stream;
            return new Promise((resolve) => {
                videoElement.onloadedmetadata = () => {
                    videoElement.play();
                    resolve(true);
                };
            });
        } catch (err) {
            console.error("Camera access denied", err);
            return false;
        }
    }

    function stopStream(videoElement) {
        if (videoElement.srcObject) {
            videoElement.srcObject.getTracks().forEach(track => track.stop());
            videoElement.srcObject = null;
        }
        if (scanInterval) {
            clearInterval(scanInterval);
            scanInterval = null;
        }
    }

    // Register Face Functions
    async function openFaceModal(studentId) {
        currentRegisterStudentId = studentId;
        const student = students.find(s => s.id === studentId);
        registerStudentName.textContent = student.name;
        faceModal.classList.add('active');
        captureFaceBtn.disabled = true;
        registerStatus.textContent = "Starting camera...";
        registerStatus.className = "scan-status";

        await loadModels();
        const camStarted = await startCamera(registerWebcam);
        if (camStarted) {
            captureFaceBtn.disabled = false;
            registerStatus.textContent = "Position face clearly, then click Capture.";
        } else {
            registerStatus.textContent = "Camera access denied.";
            registerStatus.className = "scan-status error";
        }
    }

    function closeFaceModal() {
        faceModal.classList.remove('active');
        stopStream(registerWebcam);
        currentRegisterStudentId = null;
    }

    captureFaceBtn.addEventListener('click', async () => {
        registerStatus.textContent = "Detecting face & saving picture...";
        try {
            const detection = await faceapi.detectSingleFace(registerWebcam, new faceapi.SsdMobilenetv1Options({ minConfidence: 0.3 })).withFaceLandmarks().withFaceDescriptor();
            
            if (detection) {
                const studentIndex = students.findIndex(s => s.id === currentRegisterStudentId);
                
                const tempCanvas = document.createElement('canvas');
                const size = 150;
                tempCanvas.width = size;
                tempCanvas.height = size;
                const ctx = tempCanvas.getContext('2d');
                
                const minDim = Math.min(registerWebcam.videoWidth, registerWebcam.videoHeight);
                const startX = (registerWebcam.videoWidth - minDim) / 2;
                const startY = (registerWebcam.videoHeight - minDim) / 2;
                
                ctx.translate(size, 0);
                ctx.scale(-1, 1);
                ctx.drawImage(registerWebcam, startX, startY, minDim, minDim, 0, 0, size, size);
                
                const profilePic = tempCanvas.toDataURL('image/jpeg', 0.6);

                students[studentIndex].faceDescriptor = Array.from(detection.descriptor);
                students[studentIndex].profilePic = profilePic;
                saveData();
                faceMatcher = createFaceMatcher();
                
                registerStatus.textContent = "Face & Picture saved successfully!";
                registerStatus.className = "scan-status success";
                setTimeout(closeFaceModal, 1500);
                renderAll();
            } else {
                registerStatus.textContent = "No face detected. Get closer and ensure good lighting.";
                registerStatus.className = "scan-status error";
            }
        } catch(e) {
             registerStatus.textContent = "Error: " + e.message;
        }
    });

    // Scanner Functions
    startScannerBtn.addEventListener('click', async () => {
        if (isVideoPlaying) {
            stopScanner();
            return;
        }
        
        scanStatus.textContent = "Starting scanner...";
        scanStatus.className = "scan-status";
        
        await loadModels();
        faceMatcher = createFaceMatcher();
        
        const camStarted = await startCamera(webcam);
        if (camStarted) {
            isVideoPlaying = true;
            startScannerBtn.innerHTML = '<i class="fas fa-stop"></i> Stop Scanner';
            startScannerBtn.style.background = 'var(--danger)';
            scanStatus.textContent = faceMatcher ? "Scanning for faces..." : "Scanner active (No faces registered yet)";
            scannerOverlay.classList.add('active');

            overlay.width = webcam.videoWidth;
            overlay.height = webcam.videoHeight;

            scanInterval = setInterval(scanForFaces, 1000);
        } else {
            scanStatus.textContent = "Camera access denied.";
            scanStatus.className = "scan-status error";
        }
    });

    function stopScanner() {
        stopStream(webcam);
        isVideoPlaying = false;
        startScannerBtn.innerHTML = '<i class="fas fa-video"></i> Start Camera';
        startScannerBtn.style.background = '';
        scannerOverlay.classList.remove('active');
        const ctx = overlay.getContext('2d');
        ctx.clearRect(0, 0, overlay.width, overlay.height);
        scanStatus.textContent = "Scanner stopped.";
        scanStatus.className = "scan-status";
    }

    async function scanForFaces() {
        if (!isVideoPlaying) return;

        try {
            const detections = await faceapi.detectAllFaces(webcam, new faceapi.SsdMobilenetv1Options({ minConfidence: 0.3 })).withFaceLandmarks().withFaceDescriptors();
            
            const ctx = overlay.getContext('2d');
            ctx.clearRect(0, 0, overlay.width, overlay.height);

            if (detections.length > 0) {
                const displaySize = { width: webcam.videoWidth, height: webcam.videoHeight };
                const resizedDetections = faceapi.resizeResults(detections, displaySize);
                
                faceapi.draw.drawDetections(overlay, resizedDetections);

                for (const detection of detections) {
                    if (!faceMatcher) {
                        scanStatus.textContent = "Face detected! (Register a face in Manage Tab to match)";
                        scanStatus.className = "scan-status";
                        continue;
                    }
                    const match = faceMatcher.findBestMatch(detection.descriptor);
                    if (match.label !== 'unknown') {
                        const studentId = match.label;
                        const student = students.find(s => s.id === studentId);
                        
                        if (!attendanceData[currentDate] || !attendanceData[currentDate][studentId] || attendanceData[currentDate][studentId].status !== 'present') {
                            
                            // Capture daily verification photo
                            const tempCanvas = document.createElement('canvas');
                            const size = 100;
                            tempCanvas.width = size;
                            tempCanvas.height = size;
                            const tCtx = tempCanvas.getContext('2d');
                            const minDim = Math.min(webcam.videoWidth, webcam.videoHeight);
                            const startX = (webcam.videoWidth - minDim) / 2;
                            const startY = (webcam.videoHeight - minDim) / 2;
                            tCtx.translate(size, 0);
                            tCtx.scale(-1, 1);
                            tCtx.drawImage(webcam, startX, startY, minDim, minDim, 0, 0, size, size);
                            const dailyPic = tempCanvas.toDataURL('image/jpeg', 0.5);

                            markAttendance(studentId, 'present', dailyPic);
                            scanStatus.textContent = `Matched: ${student.name} (Present)`;
                            scanStatus.className = "scan-status success";
                            
                            clearInterval(scanInterval);
                            setTimeout(() => {
                                if(isVideoPlaying) scanInterval = setInterval(scanForFaces, 1000);
                            }, 2000);
                        } else {
                            scanStatus.textContent = `${student.name} is already present today!`;
                            scanStatus.className = "scan-status success";
                        }
                    } else {
                        scanStatus.textContent = "Unknown face detected.";
                        scanStatus.className = "scan-status error";
                    }
                }
            } else {
                scanStatus.textContent = "Scanning... No face found. Improve lighting.";
                scanStatus.className = "scan-status";
            }
        } catch (e) {
            console.error(e);
            scanStatus.textContent = "Error during scan: " + e.message;
        }
    }


    // --- Render Functions --- //
    function updateStats() {
        totalStudentsEl.textContent = students.length;
        
        let presentCount = 0;
        if (attendanceData[currentDate]) {
            presentCount = Object.values(attendanceData[currentDate]).filter(record => {
                return (record.status === 'present' || record === 'present');
            }).length;
        }
        presentCountEl.textContent = presentCount;

        const paidCount = students.filter(s => {
            const val = s.payments && s.payments[currentPaymentMonth];
            return val && (val === 'paid' || parseFloat(val) > 0);
        }).length;
        if (paidCountEl) paidCountEl.textContent = paidCount;
    }

    function renderAttendanceList() {
        if (students.length === 0) {
            attendanceList.innerHTML = '<div style="text-align:center; padding: 20px; color: var(--text-muted)">No students added yet.</div>';
            return;
        }

        attendanceList.innerHTML = '';
        const currentDayData = attendanceData[currentDate] || {};

        students.forEach(student => {
            let status = null;
            if (currentDayData[student.id]) {
                status = typeof currentDayData[student.id] === 'string' ? currentDayData[student.id] : currentDayData[student.id].status;
            }
            
            const card = document.createElement('div');
            card.className = 'student-card';
            card.innerHTML = `
                <div class="student-info">
                    ${getAvatarHTML(student)}
                    <div class="student-name">${student.name}</div>
                </div>
                <div class="attendance-actions">
                    <button class="status-btn present ${status === 'present' ? 'active' : ''}" data-id="${student.id}" data-status="present">
                        <i class="fas fa-check"></i>
                    </button>
                    <button class="status-btn absent ${status === 'absent' ? 'active' : ''}" data-id="${student.id}" data-status="absent">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            `;
            attendanceList.appendChild(card);
        });

        document.querySelectorAll('#attendanceList .status-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const button = e.currentTarget;
                markAttendance(button.dataset.id, button.dataset.status);
            });
        });
    }

    function renderPaymentList() {
        if (!paymentList) return;
        
        if (students.length === 0) {
            paymentList.innerHTML = '<div style="text-align:center; padding: 20px; color: var(--text-muted)">No students added yet.</div>';
            return;
        }

        paymentList.innerHTML = '';
        const todayDay = new Date().getDate();
        const dueDate = teacherProfile.dueDate || 10;

        students.forEach(student => {
            const amountPaid = (student.payments && student.payments[currentPaymentMonth]) || '';
            const isPaid = amountPaid && (amountPaid === 'paid' || parseFloat(amountPaid) > 0);
            
            // Due Date Reminder logic
            let reminderHtml = '';
            if (!isPaid && todayDay > dueDate) {
                reminderHtml = `<div class="due-reminder">OVERDUE (Due on ${dueDate}th)</div>`;
            }

            const card = document.createElement('div');
            card.className = 'student-card';
            card.innerHTML = `
                <div class="student-info">
                    ${getAvatarHTML(student)}
                    <div>
                        <div class="student-name">${student.name}</div>
                        ${reminderHtml}
                    </div>
                </div>
                <div class="payment-amount-container">
                    <input type="number" class="payment-input" data-id="${student.id}" placeholder="Amount" value="${amountPaid === 'paid' ? '' : amountPaid}">
                    <div style="font-size: 10px; color: var(--text-muted)">${isPaid ? '✓ RECORDED' : 'NOT PAID'}</div>
                </div>
            `;
            paymentList.appendChild(card);
        });

        document.querySelectorAll('.payment-input').forEach(input => {
            input.addEventListener('change', (e) => {
                updatePaymentAmount(e.target.dataset.id, e.target.value);
            });
        });
    }

    function updatePaymentAmount(studentId, amount) {
        const student = students.find(s => s.id === studentId);
        if (student) {
            if (!student.payments) student.payments = {};
            student.payments[currentPaymentMonth] = amount;
            saveData();
            updateStats();
            // Re-render only stats or feedback, but let's re-render list for full UI sync
            renderPaymentList();
        }
    }

    function renderHistoryList() {
        const historyDayData = attendanceData[historyDate] || {};
        const records = Object.keys(historyDayData);

        if (records.length === 0) {
            historyList.innerHTML = '<div style="text-align:center; padding: 20px; color: var(--text-muted)">No records for this date.</div>';
            return;
        }

        historyList.innerHTML = '';
        
        students.forEach(student => {
            const record = historyDayData[student.id];
            if (!record) return;

            const status = typeof record === 'string' ? record : record.status;
            const time = typeof record === 'string' ? 'Time not recorded' : record.time;
            const dailyPhoto = record.photo;
            
            let avatarHtml = getAvatarHTML(student, 'width: 36px; height: 36px; font-size: 13px; border-radius: 10px;');
            if (dailyPhoto) {
                avatarHtml = `<img src="${dailyPhoto}" class="avatar" style="width: 36px; height: 36px; object-fit: cover; border-radius: 10px; border: 2px solid var(--success);" alt="Daily Scan">`;
            }
            
            const item = document.createElement('div');
            item.className = `history-item ${status}`;
            item.innerHTML = `
                <div class="student-info">
                    ${avatarHtml}
                    <div>
                        <div class="student-name" style="font-size: 15px;">${student.name}</div>
                        <div class="history-time"><i class="fas fa-clock"></i> ${time}</div>
                    </div>
                </div>
                <div style="font-weight: 700; color: var(--${status === 'present' ? 'success' : 'danger'})">
                    ${status.toUpperCase()}
                </div>
            `;
            historyList.appendChild(item);
        });
    }

    window.openProfileModal = openProfileModal;

    function openProfileModal(studentId) {
        const student = students.find(s => s.id === studentId);
        if (!student) return;

        profileStudentId.value = student.id;
        profileName.value = student.name || '';
        profileClass.value = student.class || '';
        profileFather.value = student.fatherName || '';
        profilePhone.value = student.phone || '';
        profileSchool.value = student.schoolName || '';
        profileFee.value = student.feeAmount || '';
        profileHomework.value = student.homework || '';
        
        if (student.homeworkPic) {
            homeworkPreview.src = student.homeworkPic;
            homeworkPreview.style.display = 'block';
            startHomeworkCamBtn.innerHTML = '<i class="fas fa-redo"></i> Retake Photo';
        } else {
            homeworkPreview.style.display = 'none';
            homeworkPreview.src = '';
            startHomeworkCamBtn.innerHTML = '<i class="fas fa-camera"></i> Capture Homework';
        }

        homeworkVideoContainer.style.display = 'none';
        startHomeworkCamBtn.style.display = 'flex';

        profileNameDisplay.textContent = student.name;
        profileAvatar.innerHTML = getAvatarHTML(student, 'width: 60px; height: 60px; font-size: 24px;');

        let present = 0;
        let absent = 0;
        for (const date in attendanceData) {
            const record = attendanceData[date][studentId];
            if (record) {
                const status = typeof record === 'string' ? record : record.status;
                if (status === 'present') present++;
                if (status === 'absent') absent++;
            }
        }
        profilePresent.textContent = present;
        profileAbsent.textContent = absent;

        profileModal.classList.add('active');
    }

    function closeProfileModal() {
        profileModal.classList.remove('active');
        stopStream(homeworkVideo);
        homeworkVideoContainer.style.display = 'none';
        startHomeworkCamBtn.style.display = 'flex';
    }

    if (startHomeworkCamBtn) {
        startHomeworkCamBtn.addEventListener('click', async () => {
            startHomeworkCamBtn.style.display = 'none';
            homeworkVideoContainer.style.display = 'block';
            await startCamera(homeworkVideo);
        });
    }

    if (captureHomeworkBtn) {
        captureHomeworkBtn.addEventListener('click', () => {
            const tempCanvas = document.createElement('canvas');
            const width = homeworkVideo.videoWidth;
            const height = homeworkVideo.videoHeight;
            tempCanvas.width = width;
            tempCanvas.height = height;
            const ctx = tempCanvas.getContext('2d');
            
            // Mirror if using front camera
            ctx.translate(width, 0);
            ctx.scale(-1, 1);
            ctx.drawImage(homeworkVideo, 0, 0, width, height);
            
            const homeworkPic = tempCanvas.toDataURL('image/jpeg', 0.6);
            homeworkPreview.src = homeworkPic;
            homeworkPreview.style.display = 'block';
            
            stopStream(homeworkVideo);
            homeworkVideoContainer.style.display = 'none';
            startHomeworkCamBtn.style.display = 'flex';
            startHomeworkCamBtn.innerHTML = '<i class="fas fa-redo"></i> Retake Photo';
        });
    }

    if(profileForm) {
        profileForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const id = profileStudentId.value;
            const student = students.find(s => s.id === id);
            if (student) {
                student.name = profileName.value;
                student.class = profileClass.value;
                student.fatherName = profileFather.value;
                student.phone = profilePhone.value;
                student.schoolName = profileSchool.value;
                student.feeAmount = profileFee.value;
                student.homework = profileHomework.value;
                student.homeworkPic = homeworkPreview.src.startsWith('data:') ? homeworkPreview.src : student.homeworkPic;
                saveData();
                closeProfileModal();
                renderAll();
            }
        });
    }

    function renderManageList(searchTerm = '') {
        manageStudentList.innerHTML = '';
        
        const term = searchTerm.toLowerCase();
        const filteredStudents = students.filter(s => {
            return s.name.toLowerCase().includes(term) ||
                   (s.class && s.class.toLowerCase().includes(term)) ||
                   (s.phone && s.phone.includes(term)) ||
                   (s.fatherName && s.fatherName.toLowerCase().includes(term));
        });

        filteredStudents.forEach(student => {
            const hasFace = !!student.faceDescriptor;
            const card = document.createElement('div');
            card.className = 'student-card';
            card.innerHTML = `
                <div class="student-info" style="cursor: pointer;" onclick="openProfileModal('${student.id}')">
                    ${getAvatarHTML(student)}
                    <div class="student-name">${student.name}</div>
                </div>
                <div class="action-btns">
                    <button class="icon-btn profile-btn" data-id="${student.id}" title="Profile">
                        <i class="fas fa-user"></i>
                    </button>
                    <button class="icon-btn camera ${hasFace ? 'has-face' : ''}" data-id="${student.id}" title="Register Face">
                        <i class="fas ${hasFace ? 'fa-camera-rotate' : 'fa-camera'}"></i>
                    </button>
                    <button class="icon-btn delete" data-id="${student.id}" title="Delete Student">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            `;
            manageStudentList.appendChild(card);
        });

        document.querySelectorAll('.icon-btn.profile-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                openProfileModal(e.currentTarget.dataset.id);
            });
        });

        document.querySelectorAll('.icon-btn.camera').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                openFaceModal(e.currentTarget.dataset.id);
            });
        });

        document.querySelectorAll('.icon-btn.delete').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                deleteStudent(e.currentTarget.dataset.id);
            });
        });
    }

    function renderAll() {
        renderAttendanceList();
        renderManageList();
        renderHistoryList();
        renderPaymentList();
        updateStats();
    }

    // Initial render
    renderAll();
});
