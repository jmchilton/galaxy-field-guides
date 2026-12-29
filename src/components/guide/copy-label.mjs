export function copyLabel(box) {
  const step = box.closest('.fg-step')?.id.slice(1);
  if (step) return `the text in step ${step}`;
  return box.previousElementSibling?.getAttribute('data-copy-context') ?? 'the text below';
}
