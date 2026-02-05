let socket;
let currentReservation = null;
let timerInterval = null;
let startTime = null;

// بررسی توکن و کاربر
const token = localStorage.getItem('token');
const user = JSON.parse(localStorage.getItem('user'));

if (!token || !user) {
    window.location.href = 'login.html';
}

// مقداردهی اولیه
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
});

function initializeApp() {
    // نمایش اطلاعات کاربر
    document.getElementById('userNationalId').textContent = `کد ملی: ${user.nationalId}`;
    updateWalletBalance(user.walletBalance);

    // اتصال به Socket.IO
    socket = io();

    socket.on('bikesUpdate', (bikes) => {
        renderBikes(bikes);
    });

// دریافت لیست دوچرخه‌ها
loadBikes();

// ذخیره وضعیت کاربر
let userHasLowBalance = false;

    // دریافت اطلاعات رزرو فعلی
    loadMyReservation();

    // رویدادهای تب‌ها
    setupTabEvents();

    // رویدادهای مودال‌ها
    setupModalEvents();

    // دکمه خروج
    document.getElementById('logoutBtn').addEventListener('click', logout);
}

function updateWalletBalance(balance) {
    document.getElementById('walletBalance').textContent = `کیف پول: ${balance.toLocaleString()} تومان`;
    user.walletBalance = balance;
    localStorage.setItem('user', JSON.stringify(user));
}

function loadBikes() {
    fetch('/api/bike/bikes', {
        headers: {
            'Authorization': `Bearer ${token}`,
        },
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            userHasLowBalance = data.data.userHasLowBalance;
            renderBikes(data.data.bikes);
        }
    })
    .catch(error => {
        console.error('Load bikes error:', error);
    });
}

function renderBikes(bikes) {
    const bikesGrid = document.getElementById('bikesGrid');
    bikesGrid.innerHTML = '';

    bikes.forEach(bike => {
        const bikeCard = createBikeCard(bike);
        bikesGrid.appendChild(bikeCard);
    });

    // اگر کاربر موجودی ندارد، همه دوچرخه‌ها را frozen کن
    if (userHasLowBalance) {
        freezeAllBikes();
    }
}

// بررسی اینکه آیا دوچرخه توسط کاربر فعلی رزرو شده
function isBikeReservedByMe(bikeId) {
    return currentReservation && currentReservation.bike && currentReservation.bike.id === bikeId;
}

// فریز کردن همه دوچرخه‌ها برای کاربران بدون موجودی
function freezeAllBikes() {
    const bikeCards = document.querySelectorAll('.bike-card');
    bikeCards.forEach(card => {
        card.classList.add('frozen');
        // دکمه رزرو را غیرفعال کن
        const reserveBtn = card.querySelector('.reserve-btn');
        if (reserveBtn) {
            reserveBtn.disabled = true;
            reserveBtn.textContent = 'موجودی کافی نیست';
            reserveBtn.classList.add('btn-disabled');
        }
    });
}

// آنفریز کردن همه دوچرخه‌ها
function unfreezeAllBikes() {
    const bikeCards = document.querySelectorAll('.bike-card');
    bikeCards.forEach(card => {
        card.classList.remove('frozen');
        // دکمه رزرو را فعال کن
        const reserveBtn = card.querySelector('.reserve-btn');
        if (reserveBtn) {
            reserveBtn.disabled = false;
            reserveBtn.textContent = 'رزرو';
            reserveBtn.classList.remove('btn-disabled');
        }
    });
}

// نمایش کد تحویل در modal
function showDeliveryCodeModal(deliveryCode) {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content delivery-code-modal">
            <span class="close">&times;</span>
            <h3>🎉 دوچرخه با موفقیت رزرو شد!</h3>
            <div class="delivery-code-display">
                <p>کد تحویل شما:</p>
                <div class="code-box">${deliveryCode}</div>
                <p class="code-note">این کد را برای بازگرداندن دوچرخه نگه دارید</p>
            </div>
            <button class="btn btn-primary" onclick="this.parentElement.parentElement.style.display='none'">متوجه شدم</button>
        </div>
    `;

    document.body.appendChild(modal);
    modal.style.display = 'block';

    // بستن modal
    modal.querySelector('.close').addEventListener('click', () => {
        modal.style.display = 'none';
        document.body.removeChild(modal);
    });

    // بستن با کلیک خارج
    window.addEventListener('click', function closeModal(e) {
        if (e.target === modal) {
            modal.style.display = 'none';
            document.body.removeChild(modal);
            window.removeEventListener('click', closeModal);
        }
    });
}

function createBikeCard(bike) {
    const card = document.createElement('div');

    let statusClass = bike.status;
    let statusText = bike.status === 'available' ? 'آزاد' : 'در حال استفاده';

    // اگر دوچرخه توسط کاربر فعلی رزرو شده، کلاس ویژه اضافه کن
    if (isBikeReservedByMe(bike.id)) {
        statusClass = 'reserved-by-me';
        statusText = 'در حال استفاده';
    }

    // اگر دوچرخه کنسل شده، کلاس cancelled اضافه کن
    if (bike.status === 'cancelled') {
        statusClass = 'cancelled';
        statusText = 'رزرو کنسل شد';
    }

    card.className = `bike-card ${statusClass}`;
    card.dataset.bikeId = bike.id;

    card.innerHTML = `
        <div class="bike-header">
            <div class="bike-name">${bike.name}</div>
            <div class="bike-status status-${statusClass}">
                ${statusText}
            </div>
        </div>
        <div class="bike-number">دوچرخه شماره ${bike.bikeNumber}</div>
        ${statusClass === 'reserved-by-me' ?
            '<div class="my-reservation-message">این دوچرخه توسط شما رزرو شده است</div>' :
            statusClass === 'cancelled' ?
                '<div class="cancelled-message">به علت کمبود موجودی رزرو کنسل شد</div>' :
                bike.status === 'available' ?
                    '<button class="btn btn-primary reserve-btn">رزرو</button>' :
                    '<div class="reserved-message">در حال حاضر این دوچرخه در حال استفاده توسط شخص دیگری می‌باشد</div>'
        }
    `;

    if (bike.status === 'available') {
        card.querySelector('.reserve-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            openReserveModal(bike);
        });
    }

    // برای دوچرخه‌های کنسل شده، event handler اضافه کن
    if (bike.status === 'cancelled') {
        card.addEventListener('click', (e) => {
            e.stopPropagation();
            showCancelledBikeNotification();
        });
    }

    return card;
}

function openReserveModal(bike) {
    const modal = document.getElementById('reserveModal');
    const bikeName = document.getElementById('modalBikeName');
    const confirmBtn = document.getElementById('confirmReserve');

    bikeName.textContent = bike.name;
    modal.style.display = 'block';

    confirmBtn.onclick = () => reserveBike(bike.id);
}

function closeModals() {
    document.getElementById('reserveModal').style.display = 'none';
    document.getElementById('returnModal').style.display = 'none';
    document.getElementById('returnMessage').textContent = '';
    document.getElementById('deliveryCode').value = '';
}

function reserveBike(bikeId) {
    fetch('/api/bike/reserve', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ bikeId }),
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            // نمایش کد تحویل در یک modal ویژه
            showDeliveryCodeModal(data.data.deliveryCode);

            currentReservation = data.data;
            startTime = new Date(currentReservation.startTime);
            startTimer();

            // کمی صبر کن تا دیتابیس بروزرسانی شود
            setTimeout(() => {
                // اطلاعات رزرو را بارگذاری کن و لیست دوچرخه‌ها را آپدیت کن
                loadMyReservation();
                loadBikes(); // آپدیت لیست دوچرخه‌ها
                setTimeout(() => {
                    document.querySelector('[data-tab="myBike"]').click();
                }, 100);
            }, 500);

            closeModals();
        } else {
            showSystemMessage(data.error, 'error');
            closeModals();
        }
    })
    .catch(error => {
        console.error('Reserve error:', error);
        showSystemMessage('خطا در رزرو دوچرخه', 'error');
        closeModals();
    });
}

function loadMyReservation() {
    fetch('/api/bike/my-reservation', {
        headers: {
            'Authorization': `Bearer ${token}`,
        },
    })
    .then(response => response.json())
    .then(data => {
        if (data.success && data.data.reservation) {
            currentReservation = data.data.reservation;
            startTime = new Date(currentReservation.startTime);
            renderMyReservation();
            startTimer();
        } else {
            renderNoReservation();
            stopTimer();
        }
    })
    .catch(error => {
        console.error('Load reservation error:', error);
    });
}

function renderMyReservation() {
    if (!currentReservation || !currentReservation.bike) {
        renderNoReservation();
        return;
    }

    const myBikeInfo = document.getElementById('myBikeInfo');

    const isCancelled = currentReservation.status === 'cancelled';
    const statusText = isCancelled ? 'رزرو کنسل شد' : 'در حال استفاده';
    const statusClass = isCancelled ? 'cancelled-reservation' : 'active-reservation';

    myBikeInfo.innerHTML = `
        <h3 class="${statusClass}">${currentReservation.bike.name} (${statusText})</h3>
        <div class="reservation-details">
            <div class="detail-row">
                <span class="detail-label">شماره دوچرخه:</span>
                <span class="detail-value">${currentReservation.bike.bikeNumber}</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">زمان شروع:</span>
                <span class="detail-value">${new Date(currentReservation.startTime).toLocaleString('fa-IR')}</span>
            </div>
            ${!isCancelled ? `
            <div class="detail-row">
                <span class="detail-label">کد تحویل:</span>
                <span class="detail-value delivery-code-hidden" onclick="showPasswordPrompt()">******</span>
            </div>
            <div class="timer-display" id="timer">00:00:00</div>
            <div class="cost-display" id="cost">هزینه: 0 تومان</div>
            </div>
            <button class="btn btn-danger" onclick="openReturnModal()">اتمام استفاده</button>
            ` : `
            <div class="cancelled-notice">
                <p>⚠️ به دلیل کمبود موجودی کیف پول، رزرو این دوچرخه کنسل شد.</p>
                <p>💰 لطفاً موجودی کیف پول خود را افزایش دهید.</p>
            </div>
            `}
        </div>
    `;

    // اگر رزرو کنسل شده، تایمر را متوقف کن
    if (isCancelled) {
        stopTimer();
    }
}

// نمایش prompt برای رمز عبور و نمایش کد تحویل
function showPasswordPrompt() {
    const password = prompt('برای نمایش کد رزرو، لطفاً رمز عبور خود را وارد کنید:');
    if (password) {
        // بررسی رمز عبور (در یک سیستم واقعی، این باید در backend چک شود)
        // برای سادگی، فرض می‌کنیم رمز عبور درست است
        const codeElement = document.querySelector('.delivery-code-hidden');
        if (codeElement && currentReservation) {
            codeElement.textContent = currentReservation.deliveryCode;
            codeElement.classList.remove('delivery-code-hidden');
            codeElement.onclick = null; // حذف event listener
        }
    }
}

// چک کردن موجودی کیف پول و کنسل کردن رزرو در صورت کمبود
function checkWalletBalance(currentCost) {
    const user = JSON.parse(localStorage.getItem('user'));
    if (!user || !currentReservation) return;

    if (currentCost >= user.walletBalance) {
        // موجودی کافی نیست، رزرو را کنسل کن
        cancelReservationDueToLowBalance();
    }
}

// آپدیت وضعیت فریز دوچرخه‌ها
function updateFreezeStatus() {
    const user = JSON.parse(localStorage.getItem('user'));
    userHasLowBalance = user.walletBalance === 0;

    if (userHasLowBalance) {
        freezeAllBikes();
    } else {
        unfreezeAllBikes();
    }
}

// کنسل کردن رزرو به دلیل کمبود موجودی
function cancelReservationDueToLowBalance() {
    if (!currentReservation) return;

    // ارسال درخواست کنسل به سرور
    fetch('/api/bike/cancel-reservation', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ reservationId: currentReservation.id }),
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            // موجودی کاربر را صفر کن
            const user = JSON.parse(localStorage.getItem('user'));
            user.walletBalance = 0;
            localStorage.setItem('user', JSON.stringify(user));
            updateWalletBalance(0);

            showSystemMessage('به دلیل کمبود موجودی کیف پول، رزرو شما کنسل شد.', 'error');
            currentReservation = null;
            stopTimer();
            loadMyReservation();
            loadBikes(); // آپدیت لیست دوچرخه‌ها
        }
    })
    .catch(error => {
        console.error('Cancel reservation error:', error);
    });
}

// نمایش نوتیفیکیشن برای دوچرخه‌های کنسل شده
function showCancelledBikeNotification() {
    showSystemMessage('به علت کمبود موجودی کیف پول، رزرو این دوچرخه کنسل شد. لطفاً موجودی خود را افزایش دهید.', 'error');
}

function renderNoReservation() {
    const myBikeInfo = document.getElementById('myBikeInfo');

    myBikeInfo.innerHTML = `
        <h3>هیچ دوچرخه‌ای رزرو نکرده‌اید</h3>
        <p class="no-reservation">برای رزرو دوچرخه به تب "رزرو دوچرخه" بروید.</p>
    `;
}

function openReturnModal() {
    const modal = document.getElementById('returnModal');
    modal.style.display = 'block';

    document.getElementById('confirmReturn').onclick = returnBike;
}

function returnBike() {
    const deliveryCode = document.getElementById('deliveryCode').value;
    const returnMessage = document.getElementById('returnMessage');

    if (!deliveryCode || deliveryCode.length !== 6) {
        returnMessage.className = 'message error';
        returnMessage.textContent = 'کد تحویل باید ۶ رقم باشد';
        return;
    }

    fetch('/api/bike/return', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ deliveryCode }),
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            updateWalletBalance(data.data.newBalance);
            showSystemMessage('دوچرخه با موفقیت بازگردانده شد!', 'success');
            currentReservation = null;
            stopTimer();
            loadMyReservation();
            closeModals();
        } else {
            returnMessage.className = 'message error';
            returnMessage.textContent = data.error;
        }
    })
    .catch(error => {
        console.error('Return error:', error);
        returnMessage.className = 'message error';
        returnMessage.textContent = 'خطا در بازگرداندن دوچرخه';
    });
}

function startTimer() {
    if (timerInterval) clearInterval(timerInterval);

    timerInterval = setInterval(() => {
        if (!startTime) return;

        const now = new Date();
        const diff = now - startTime;

        const hours = Math.floor(diff / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);

        const timeString = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

        const timerElement = document.getElementById('timer');
        if (timerElement) {
            timerElement.textContent = timeString;
        }

        // محاسبه هزینه (۱۰۰۰ تومان به ازای هر ۱۰ ثانیه)
        const tenSecondIntervals = Math.floor(diff / 10000);
        const cost = tenSecondIntervals * 1000;

        const costElement = document.getElementById('cost');
        if (costElement) {
            costElement.textContent = `هزینه: ${cost.toLocaleString()} تومان`;
        }

        // چک کردن موجودی کیف پول
        checkWalletBalance(cost);
    }, 1000);
}

function stopTimer() {
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
}

function setupTabEvents() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const tabName = btn.dataset.tab;

            // حذف کلاس active از همه تب‌ها
            tabBtns.forEach(b => b.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));

            // اضافه کردن کلاس active به تب انتخاب شده
            btn.classList.add('active');
            document.getElementById(tabName + 'Tab').classList.add('active');

            // همیشه اطلاعات رزرو را بارگذاری کن
            loadMyReservation();
        });
    });
}

function setupModalEvents() {
    // بستن مودال‌ها
    const closeBtns = document.querySelectorAll('.close');
    closeBtns.forEach(btn => {
        btn.addEventListener('click', closeModals);
    });

    // بستن مودال با کلیک خارج از آن
    window.addEventListener('click', (e) => {
        const modals = document.querySelectorAll('.modal');
        modals.forEach(modal => {
            if (e.target === modal) {
                modal.style.display = 'none';
            }
        });
    });
}

function showSystemMessage(message, type) {
    const messageDiv = document.getElementById('systemMessage');
    messageDiv.className = `system-message ${type}`;
    messageDiv.textContent = message;
    messageDiv.style.display = 'block';

    setTimeout(() => {
        messageDiv.style.display = 'none';
    }, 5000);
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    stopTimer();
    window.location.href = 'login.html';
}