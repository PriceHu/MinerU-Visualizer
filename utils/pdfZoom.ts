export function getFitScale(
  pageSize: { width: number; height: number },
  viewerSize: { width: number; height: number },
): number {
  return Math.min(
    1,
    viewerSize.width / pageSize.width,
    viewerSize.height / pageSize.height,
  );
}

export function getAutoFitScale(
  currentScale: number,
  pageSize: { width: number; height: number },
  viewerSize: { width: number; height: number },
): number {
  const pageIsTooLarge =
    pageSize.width * currentScale > viewerSize.width ||
    pageSize.height * currentScale > viewerSize.height;
  return pageIsTooLarge ? getFitScale(pageSize, viewerSize) : currentScale;
}
