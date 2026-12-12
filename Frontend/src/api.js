// The only place that talks to the backend.
// Pages never call fetch directly. They use api.get / api.post / api.patch.

const BASE_URL = '/api';

function notifyError(message) {
  window.dispatchEvent(new CustomEvent('app-notification', {
    detail: { message, type: 'error' },
  }));
}

function errorMessage(value) {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return value.map(errorMessage).join(', ');
  if (value && typeof value === 'object') {
    return Object.values(value).map(errorMessage).filter(Boolean).join(', ');
  }
  return '';
}

async function request(path, method, body) {
  const options = {
    method,
    credentials: 'include', // required: sends the login cookie with every request
    headers: {},
  };

  if (body) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(BASE_URL + path, options);
  } catch (err) {
    const error = new Error('Unable to reach the server. Check your connection and try again.');
    notifyError(error.message);
    throw error;
  }

  // Some error responses may have no JSON body, so fall back to an empty object
  let data = {};
  try {
    data = await response.json();
  } catch (err) {
    data = {};
  }

  if (!response.ok) {
    // The backend is not consistent about the error field name:
    //   msg     -> most errors
    //   message -> rate limit (429) and blocked token
    //   errors  -> register / login validation
    const text =
      errorMessage(data.msg) ||
      errorMessage(data.message) ||
      errorMessage(data.errors) ||
      'Something went wrong. Please try again.';
    const error = new Error(text);
    error.status = response.status;

    // 401 means the login is missing or expired. Tell AuthContext so it can send the user to the login page.
    if (response.status === 401) {
      window.dispatchEvent(new Event('session-expired'));
    }
    if (!(response.status === 401 && path === '/user/me')) {
      notifyError(text);
    }
    throw error;
  }

  return data;
}

export const api = {
  get: (path) => request(path, 'GET'),
  post: (path, body) => request(path, 'POST', body || {}),
  patch: (path, body) => request(path, 'PATCH', body),
};
