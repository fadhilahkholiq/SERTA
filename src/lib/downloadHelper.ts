/**
 * Triggers a browser download from raw bytes or text and immediately revokes the
 * temporary Object URL to avoid memory leaks.
 */
export function triggerBlobDownload(
  data: ArrayBuffer | Uint8Array | string,
  mimeType: string,
  fileName: string
): void {
  const blob =
    typeof data === 'string'
      ? new Blob([data], { type: mimeType })
      : data instanceof Uint8Array
        ? new Blob([new Uint8Array(data)], { type: mimeType })
        : new Blob([data], { type: mimeType });

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  // Revoke asynchronously so browser finishes initiating the download stream
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1500);
}
