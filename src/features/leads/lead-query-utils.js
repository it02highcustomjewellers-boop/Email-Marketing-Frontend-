export const parseQueryParams = (search = "") => Object.fromEntries(new URLSearchParams(search).entries());
const query = (values) => new URLSearchParams(Object.entries(values).filter(([, value]) => value !== "" && value != null)).toString();
export const buildCrmLeadsQueryParams = query;
export const buildAutoLeadsQueryParams = query;
export const calculatePagination = ({ page = 1, limit = 10, total = 0 } = {}) => ({ page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)), hasPreviousPage: page > 1, hasNextPage: page < Math.ceil(total / limit) });
