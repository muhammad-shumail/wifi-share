// navigator.clipboard only exists on HTTPS and localhost. Devices on the LAN
// open this app over plain HTTP, so fall back to a hidden textarea there.
export async function copyText(text: string): Promise<void> {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(text);
  }
  const area = document.createElement("textarea");
  area.value = text;
  area.style.position = "fixed";
  area.style.opacity = "0";
  // Stay inside an open dialog, otherwise its focus trap blocks the selection
  (document.querySelector('[role="dialog"]') ?? document.body).appendChild(area);
  area.select();
  const copied = document.execCommand("copy");
  area.remove();
  if (!copied) throw new Error("Copy failed");
}
