export function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function currentMonthKey(): string {
  return todayISO().slice(0, 7);
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const [yStr, mStr] = monthKey.split('-');
  const year = Number(yStr);
  const monthIndex = Number(mStr) - 1;
  if (Number.isNaN(year) || Number.isNaN(monthIndex)) {
    return currentMonthKey();
  }
  const d = new Date(year, monthIndex + deltaMonths, 1);
  const ny = d.getFullYear();
  const nm = String(d.getMonth() + 1).padStart(2, '0');
  return `${ny}-${nm}`;
}

export function formatMonthLabel(monthKey: string): string {
  const [yStr, mStr] = monthKey.split('-');
  const year = Number(yStr);
  const monthIndex = Number(mStr) - 1;
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  if (Number.isNaN(year) || monthIndex < 0 || monthIndex > 11) {
    return monthKey;
  }
  return `${months[monthIndex]} ${year}`;
}

export function matchesMonth(isoDate: string | undefined, monthKey: string | null): boolean {
  if (!monthKey) return true;
  if (!isoDate) return false;
  return isoDate.slice(0, 7) === monthKey;
}

export function formatPKR(amount: number, showSign = false): string {
  const isNegative = amount < 0;
  const abs = Math.abs(amount);
  const hasDecimals = Math.round(abs * 100) % 100 !== 0;

  const formattedNumber = abs.toLocaleString('en-PK', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  });

  if (isNegative) {
    return `-Rs. ${formattedNumber}`;
  }
  if (showSign && amount > 0) {
    return `+Rs. ${formattedNumber}`;
  }
  return `Rs. ${formattedNumber}`;
}

export function formatShortDate(isoDate: string): string {
  if (!isoDate) return '';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return isoDate;
  }
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  const day = String(date.getDate()).padStart(2, '0');
  return `${day} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatPaymentMethod(method?: string): string {
  switch (method) {
    case 'cash':
      return 'Cash';
    case 'bank_transfer':
      return 'Bank Transfer';
    case 'jazzcash':
      return 'JazzCash';
    case 'easypaisa':
      return 'EasyPaisa';
    case 'cheque':
      return 'Cheque';
    default:
      return 'Other';
  }
}
