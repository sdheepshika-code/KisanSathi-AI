export function formatInr(amount: number): string {
  if (!Number.isFinite(amount)) {
    return '₹0';
  }
  const rounded = Math.round(amount);
  const sign = rounded < 0 ? '-' : '';
  const abs = Math.abs(rounded);
  return `${sign}₹${abs.toLocaleString('en-IN')}`;
}

export function formatNumberIn(value: number): string {
  if (!Number.isFinite(value)) {
    return '0';
  }
  return Math.round(value).toLocaleString('en-IN');
}

export function formatRoi(multiplier: number): string {
  if (!Number.isFinite(multiplier)) {
    return '0.0x';
  }
  return `${multiplier.toFixed(1)}x`;
}

export function formatDateShort(isoString: string): string {
  try {
    const date = new Date(isoString);
    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return isoString;
  }
}
