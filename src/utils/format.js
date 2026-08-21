// Format Rupiah
export function formatRupiah(amount) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

// Format tanggal Indonesia
export function formatDate(dateStr) {
  const date = new Date(dateStr);
  return date.toLocaleDateString('id-ID', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function formatDateShort(dateStr) {
  const date = new Date(dateStr);
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(dateStr) {
  const date = new Date(dateStr);
  return date.toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// Get the date of the next Saturday
export function getNextSaturdayDate() {
  const now = new Date();
  const dayOfWeek = now.getDay();
  
  let daysToNextSaturday = 6 - dayOfWeek;
  if (daysToNextSaturday <= 0) {
    daysToNextSaturday += 7;
  }
  
  const nextSat = new Date(now.getTime() + daysToNextSaturday * 24 * 60 * 60 * 1000);
  
  return nextSat.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
}

// Get week key: 2025-W01
export function getCurrentWeekKey() {
  const now = new Date();
  // WIB offset
  const wib = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  const year = wib.getUTCFullYear();
  const startOfYear = new Date(Date.UTC(year, 0, 1));
  const dayOfYear = Math.floor((wib - startOfYear) / 86400000);
  const weekNumber = Math.ceil((dayOfYear + startOfYear.getUTCDay() + 1) / 7);
  return `${year}-W${String(weekNumber).padStart(2, '0')}`;
}

// Format week key to readable (handles both YYYY-WXX and YYYY-MM-DD)
export function formatWeekKey(weekKey) {
  if (!weekKey) return '';
  if (weekKey.includes('-W')) {
    const [yearStr, weekStr] = weekKey.split('-W');
    const year = parseInt(yearStr);
    const week = parseInt(weekStr);
    
    // Find Monday of the ISO week
    const simple = new Date(year, 0, 1 + (week - 1) * 7);
    const dow = simple.getDay();
    const ISOweekStart = simple;
    if (dow <= 4)
      ISOweekStart.setDate(simple.getDate() - simple.getDay() + 1);
    else
      ISOweekStart.setDate(simple.getDate() + 8 - simple.getDay());
      
    // Saturday is Monday + 5 days
    const saturday = new Date(ISOweekStart.getTime() + 5 * 86400000);
    const dd = String(saturday.getDate()).padStart(2, '0');
    const mm = String(saturday.getMonth() + 1).padStart(2, '0');
    const yyyy = saturday.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  }
  
  // Format YYYY-MM-DD to DD/MM/YYYY
  const parts = weekKey.split('-');
  if (parts.length === 3) {
    const datePart = parts[2].split('T')[0];
    return `${datePart}/${parts[1]}/${parts[0]}`;
  }
  return weekKey;
}

// Status label bahasa Indonesia
export function getStatusLabel(status) {
  const labels = {
    baru: 'Baru',
    diproses: 'Diproses',
    dikirim: 'Dikirim',
    selesai: 'Selesai',
  };
  return labels[status] || status;
}

// Percentage
export function getQuotaPercent(used, quota) {
  return Math.min(100, Math.round((used / quota) * 100));
}

// Nama hari
export function getDayName(dayIndex) {
  return ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'][dayIndex];
}

// Copy to clipboard
export async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

// Toast notification
export function showToast(message, type = 'info', duration = 3000) {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, duration);
}
