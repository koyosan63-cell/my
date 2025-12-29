// متغيرات التطبيق
let autoRefreshInterval = null;
let isAutoRefreshEnabled = true;
let lastUpdateTime = null;

// عناصر DOM
const mainTemperatureEl = document.getElementById('mainTemperature');
const statusTextEl = document.getElementById('statusText');
const statusIndicatorEl = document.getElementById('statusIndicator');
const lastUpdateEl = document.getElementById('lastUpdate');
const cpuInfoGrid = document.getElementById('cpuInfoGrid');
const temperatureDetailsEl = document.getElementById('temperatureDetails');
const autoRefreshToggleBtn = document.getElementById('autoRefreshToggle');

// تهيئة التطبيق
document.addEventListener('DOMContentLoaded', () => {
    // تحميل البيانات أول مرة
    loadData();
    
    // بدء التحديث التلقائي
    startAutoRefresh();
    
    // تحديث وقت العرض
    updateLastUpdateTime();
});

// تحميل بيانات المعالج
async function loadData() {
    try {
        // إظهار حالة التحميل
        showLoadingState(true);
        
        // جلب بيانات الحرارة
        const tempData = await window.electronAPI.getCpuTemperature();
        
        // جلب معلومات المعالج
        const cpuData = await window.electronAPI.getCpuInfo();
        
        // تحديث واجهة المستخدم بالبيانات
        updateUI(tempData, cpuData);
        
        // تحديث وقت آخر تحديث
        updateLastUpdateTime();
        
        // إخفاء حالة التحميل
        showLoadingState(false);
        
    } catch (error) {
        console.error('Error loading data:', error);
        showErrorState();
        showLoadingState(false);
    }
}

// تحديث واجهة المستخدم
function updateUI(tempData, cpuData) {
    // تحديث حرارة المعالج الرئيسية
    if (tempData && typeof tempData.main === 'number') {
        const temp = tempData.main;
        mainTemperatureEl.textContent = temp.toFixed(1);
        
        // تحديث حالة الحرارة
        updateTemperatureStatus(temp);
    } else if (tempData.error) {
        mainTemperatureEl.textContent = '--';
        statusTextEl.textContent = 'غير متاح';
        statusIndicatorEl.className = 'status-indicator';
    }
    
    // تحديث معلومات المعالج
    if (cpuData && !cpuData.error) {
        document.getElementById('manufacturer').textContent = cpuData.manufacturer || '--';
        document.getElementById('brand').textContent = cpuData.brand || '--';
        document.getElementById('cores').textContent = cpuData.cores || '--';
        document.getElementById('physicalCores').textContent = cpuData.physicalCores || '--';
    }
    
    // تحديث تفاصيل الحرارة
    updateTemperatureDetails(tempData);
}

// تحديث حالة الحرارة
function updateTemperatureStatus(temperature) {
    let status = '';
    let statusClass = '';
    
    if (temperature <= 50) {
        status = 'آمنة';
        statusClass = 'status-safe';
    } else if (temperature <= 75) {
        status = 'متوسطة';
        statusClass = 'status-warning';
    } else {
        status = 'عالية';
        statusClass = 'status-danger';
    }
    
    statusTextEl.textContent = status;
    statusIndicatorEl.className =` status-indicator ${statusClass}`
}

// تحديث تفاصيل الحرارة
function updateTemperatureDetails(tempData) {
    if (!tempData || tempData.error) {
        temperatureDetailsEl.innerHTML = `
            <div class="info-item" style="grid-column: 1 / span 2;">
                <div class="info-label">ملاحظة</div>
                <div class="info-value">لا تتوفر بيانات حرارة مفصلة لهذا النظام</div>
            </div>`
        ;
        return;
    }
    
    let detailsHTML = '';
    
    // إضافة بيانات النوى إذا كانت متاحة
    if (tempData.cores && Array.isArray(tempData.cores)) {
        tempData.cores.forEach((coreTemp, index) => {
            detailsHTML += `
                <div class="info-item">
                    <div class="info-label">النواة ${index + 1}</div>
                    <div class="info-value">${typeof coreTemp === 'number' ? coreTemp.toFixed(1) + '°C' : '--'}</div>
                </div>`
            ;
        });
    }
    
    // إضافة بيانات إضافية إذا كانت متاحة
    if (typeof tempData.max === 'number') {
        detailsHTML += `
            <div class="info-item">
                <div class="info-label">الحد الأقصى</div>
                <div class="info-value">${tempData.max.toFixed(1)}°C</div>
            </div>`
        ;
    }
    
    if (typeof tempData.socket === 'number') {
        detailsHTML += `
            <div class="info-item">
                <div class="info-label">حرارة المقبس</div>
                <div class="info-value">${tempData.socket.toFixed(1)}°C</div>
            </div>`
        ;
    }
    
    if (typeof tempData.chipset === 'number') {
        detailsHTML += `
            <div class="info-item">
                <div class="info-label">حرارة الشريحة</div>
                <div class="info-value">${tempData.chipset.toFixed(1)}°C</div>
            </div>`
        ;
    }
    
    temperatureDetailsEl.innerHTML = detailsHTML || `
        <div class="info-item" style="grid-column: 1 / span 2;">
            <div class="info-label">ملاحظة</div>
            <div class="info-value">لا تتوفر بيانات حرارة مفصلة لهذا النظام</div>
        </div>
    `;
}

// تحديث وقت آخر تحديث
function updateLastUpdateTime() {
    const now = new Date();
    lastUpdateTime = now;
    const timeString = now.toLocaleTimeString('ar-SA');
    lastUpdateEl.textContent = timeString;
}

// إظهار حالة التحميل
function showLoadingState(isLoading) {
    if (isLoading) {
        mainTemperatureEl.classList.add('pulse');
        statusTextEl.textContent = 'جاري القياس...';
    } else {
        mainTemperatureEl.classList.remove('pulse');
    }
}

// إظهار حالة الخطأ
function showErrorState() {
    mainTemperatureEl.textContent = '--';
    statusTextEl.textContent = 'خطأ في القراءة';
    statusIndicatorEl.className = 'status-indicator';
}

// تحديث البيانات يدوياً
function refreshData() {
    loadData();
}

// تبديل التحديث التلقائي
function toggleAutoRefresh() {
    if (isAutoRefreshEnabled) {
        stopAutoRefresh();
        autoRefreshToggleBtn.innerHTML = '⏱️ التحديث التلقائي: إيقاف';
    } else {
        startAutoRefresh();
        autoRefreshToggleBtn.innerHTML = '⏱️ التحديث التلقائي: تشغيل';
    }
    
    isAutoRefreshEnabled = !isAutoRefreshEnabled;
}

// بدء التحديث التلقائي
function startAutoRefresh() {
    if (autoRefreshInterval) {
        clearInterval(autoRefreshInterval);
    }
    
    autoRefreshInterval = setInterval(() => {
        loadData();
    }, 5000); // تحديث كل 5 ثواني
}

// إيقاف التحديث التلقائي
function stopAutoRefresh() {
    if (autoRefreshInterval) {
        clearInterval(autoRefreshInterval);
        autoRefreshInterval = null;
    }
}

// لضمان التوقف عن التحديث عند إغلاق الصفحة
window.addEventListener('beforeunload', () => {
    stopAutoRefresh();
});