function parsePagination(query = {}, defaultLimit = 10, maxLimit = 100) {
  const rawPage = Number(query.page);
  const rawLimit = Number(query.limit);

  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const limit =
    Number.isInteger(rawLimit) && rawLimit > 0
      ? Math.min(rawLimit, maxLimit)
      : defaultLimit;
  const offset = (page - 1) * limit;

  return { page, limit, offset };
}

function parseSort(sortParam, allowedColumns, defaultColumn, defaultDirection = 'asc') {
  if (!sortParam || typeof sortParam !== 'string') {
    return { column: defaultColumn, direction: defaultDirection };
  }

  const isDesc = sortParam.startsWith('-');
  const rawField = isDesc ? sortParam.slice(1) : sortParam;
  const [field, explicitDir] = rawField.split(':');

  const column = allowedColumns[field];
  if (!column) {
    return { column: defaultColumn, direction: defaultDirection };
  }

  let direction = isDesc ? 'desc' : 'asc';
  if (explicitDir && ['asc', 'desc'].includes(explicitDir.toLowerCase())) {
    direction = explicitDir.toLowerCase();
  }

  return { column, direction };
}

module.exports = { parsePagination, parseSort };
