export const pageOf = ({ page, pageSize } = {}, def = 20) => {
  const size = Math.min(100, Math.max(1, parseInt(pageSize) || def)); const pg = Math.max(1, parseInt(page) || 1);
  return { page: pg, pageSize: size, take: size, skip: (pg - 1) * size };
};
