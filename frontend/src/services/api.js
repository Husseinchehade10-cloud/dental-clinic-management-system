export const API_URL = 'http://localhost:3001';
// export const API_URL = 'http://192.168.10.120:3001';

export const getAuthHeaders = () => {
  const token = localStorage.getItem('dcms_token') || sessionStorage.getItem('dcms_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};
const handleJsonResponse = async (response) => {
  const text = await response.text();
  try {
    const data = JSON.parse(text);
    if (!response.ok) {
      const errMsg = data.error ? `${data.message}: ${data.error}` : data.message || 'API request failed';
      throw new Error(errMsg);
    }
    return data;
  } catch (err) {
    if (text.trim().startsWith('<')) {
      throw new Error('Backend server is offline or unreachable on port 3001 (received HTML instead of JSON). Please ensure backend is running.');
    }
    throw new Error(err.message || 'Failed to parse JSON response');
  }
};

export const loginAPI = async (role, identifier, password) => {
  const response = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role, identifier, password }),
  });
  return handleJsonResponse(response);
};

export const forgotPasswordAPI = async (email, role = 'Doctor') => {
  const response = await fetch(`${API_URL}/auth/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, role }),
  });
  return handleJsonResponse(response);
};

export const verifyOtpAPI = async (email, otp) => {
  const response = await fetch(`${API_URL}/auth/verify-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, otp }),
  });
  return handleJsonResponse(response);
};

export const resetPasswordAPI = async (email, resetToken, newPassword, role = 'Doctor') => {
  const response = await fetch(`${API_URL}/auth/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, resetToken, newPassword, role }),
  });
  return handleJsonResponse(response);
};

export const checkStaffEmailAPI = async (email, role = 'Doctor') => {
  const response = await fetch(`${API_URL}/auth/check-staff-email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, role }),
  });
  return handleJsonResponse(response);
};

export const checkPatientUsernameAPI = async (username) => {
  const response = await fetch(`${API_URL}/auth/check-patient-username`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username }),
  });
  return handleJsonResponse(response);
};

export const patientForgotPasswordAPI = async (username) => {
  const response = await fetch(`${API_URL}/auth/patient-forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username }),
  });
  const rawText = await response.text();
  let data;
  try { data = JSON.parse(rawText); } catch {
    throw new Error('Backend route not found or server offline (received non-JSON response).');
  }
  if (!response.ok) throw new Error(data.message || 'API request failed');
  return data;
};

export const getPatientResetRequestsAPI = async () => {
  const response = await fetch(`${API_URL}/auth/patient-reset-requests`, {
    headers: { ...getAuthHeaders() },
  });
  return handleJsonResponse(response);
};

export const resolvePatientResetAPI = async (requestId, newPassword) => {
  const response = await fetch(`${API_URL}/auth/resolve-patient-reset`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify({ requestId, newPassword }),
  });
  return handleJsonResponse(response);
};

export const getPatientResetHistoryAPI = async () => {
  const response = await fetch(`${API_URL}/auth/patient-reset-history`, {
    headers: { ...getAuthHeaders() },
  });
  return handleJsonResponse(response);
};

export const getSocialLinks = async () => {
  const response = await fetch(`${API_URL}/settings/social-links`);
  return handleJsonResponse(response);
};

export const updateSocialLinks = async (data) => {
  const response = await fetch(`${API_URL}/settings/social-links`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleJsonResponse(response);
};

export const getRoleBackgrounds = async () => {
  const response = await fetch(`${API_URL}/settings/role-backgrounds`);
  return handleJsonResponse(response);
};

export const updateRoleBackground = async (role, imagePath) => {
  const response = await fetch(`${API_URL}/settings/role-backgrounds/${role}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ imagePath }),
  });
  return handleJsonResponse(response);
};

export const uploadRoleBackgroundAPI = async (role, file) => {
  const formData = new FormData();
  formData.append('background', file);

  const response = await fetch(`${API_URL}/settings/role-backgrounds/${role}/upload`, {
    method: 'POST',
    body: formData,
  });
  return handleJsonResponse(response);
};

export const getDashboardStats = async () => {
  const response = await fetch(`${API_URL}/doctor/stats`);
  return handleJsonResponse(response);
};

export const getAllLabRequests = async () => {
  const response = await fetch(`${API_URL}/dental/lab-requests`);
  return handleJsonResponse(response);
};

export const getDoctorProfile = async () => {
  const response = await fetch(`${API_URL}/doctor/profile`);
  return handleJsonResponse(response);
};

export const getActiveOffers = async () => {
  const response = await fetch(`${API_URL}/offers?active=true`);
  return handleJsonResponse(response);
};

export const updateDoctorProfile = async (data) => {
  const response = await fetch(`${API_URL}/doctor/profile`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(data),
  });
  return handleJsonResponse(response);
};

export const updateDoctorPassword = async (currentPassword, newPassword) => {
  const response = await fetch(`${API_URL}/doctor/password`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify({ currentPassword, newPassword }),
  });
  return handleJsonResponse(response);
};

export const uploadDoctorAvatarAPI = async (file) => {
  const formData = new FormData();
  formData.append('avatar', file);

  const response = await fetch(`${API_URL}/doctor/avatar/upload`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: formData,
  });
  return handleJsonResponse(response);
};

export const getSpecialties = async () => {
  const response = await fetch(`${API_URL}/specialties`);
  return handleJsonResponse(response);
};

export const getSpecialtiesList = async () => {
  const response = await fetch(`${API_URL}/specialties/list`);
  return handleJsonResponse(response);
};

export const addSpecialty = async (name) => {
  const response = await fetch(`${API_URL}/specialties`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify({ name }),
  });
  return handleJsonResponse(response);
};

// ── Secretary APIs ──────────────────────────────────────────────────────────

export const getSecretaries = async () => {
  const response = await fetch(`${API_URL}/secretaries`);
  return handleJsonResponse(response);
};

export const createSecretary = async (data) => {
  const response = await fetch(`${API_URL}/secretaries`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(data),
  });
  return handleJsonResponse(response);
};

export const updateSecretary = async (id, data) => {
  const response = await fetch(`${API_URL}/secretaries/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(data),
  });
  return handleJsonResponse(response);
};

export const deleteSecretary = async (id) => {
  const response = await fetch(`${API_URL}/secretaries/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  });
  return handleJsonResponse(response);
};

export const uploadSecretaryAvatarAPI = async (file) => {
  const formData = new FormData();
  formData.append('avatar', file);
  const response = await fetch(`${API_URL}/secretaries/avatar/upload`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: formData,
  });
  return handleJsonResponse(response);
};

// ── Secretary self-service (own profile/password/avatar) ────────────────────

export const getSecretaryProfile = async () => {
  const response = await fetch(`${API_URL}/secretaries/me`, {
    headers: getAuthHeaders(),
  });
  return handleJsonResponse(response);
};

export const updateSecretaryProfile = async (data) => {
  const response = await fetch(`${API_URL}/secretaries/me`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(data),
  });
  return handleJsonResponse(response);
};

export const updateSecretaryPassword = async (currentPassword, newPassword) => {
  const response = await fetch(`${API_URL}/secretaries/me/password`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify({ currentPassword, newPassword }),
  });
  return handleJsonResponse(response);
};

export const uploadOwnSecretaryAvatarAPI = async (file) => {
  const formData = new FormData();
  formData.append('avatar', file);
  const response = await fetch(`${API_URL}/secretaries/me/avatar/upload`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: formData,
  });
  return handleJsonResponse(response);
};

// ── Availability & Schedule APIs ──────────────────────────────────────────────

export const getWorkplaces = async () => {
  const response = await fetch(`${API_URL}/availability/workplaces`);
  return handleJsonResponse(response);
};

export const createWorkplace = async (data) => {
  const response = await fetch(`${API_URL}/availability/workplaces`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleJsonResponse(response);
};

export const updateWorkplace = async (id, data) => {
  const response = await fetch(`${API_URL}/availability/workplaces/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleJsonResponse(response);
};

export const deleteWorkplace = async (id) => {
  const response = await fetch(`${API_URL}/availability/workplaces/${id}`, {
    method: 'DELETE',
  });
  return handleJsonResponse(response);
};

export const getDates = async () => {
  const response = await fetch(`${API_URL}/availability/dates`);
  return handleJsonResponse(response);
};

export const getSchedules = async (workplaceId) => {
  const response = await fetch(`${API_URL}/availability/schedules/${workplaceId}`);
  return handleJsonResponse(response);
};

export const createSchedule = async (workplaceId, data) => {
  const response = await fetch(`${API_URL}/availability/schedules/${workplaceId}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleJsonResponse(response);
};

export const deleteSchedule = async (workplaceId, dateId, startTime) => {
  const response = await fetch(`${API_URL}/availability/schedules/${workplaceId}/${dateId}/${startTime}`, {
    method: 'DELETE',
  });
  return handleJsonResponse(response);
};

export const getPosts = async () => {
  const response = await fetch(`${API_URL}/posts`);
  return handleJsonResponse(response);
};

export const createPost = async (data) => {
  const response = await fetch(`${API_URL}/posts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleJsonResponse(response);
};

export const updatePost = async (id, data) => {
  const response = await fetch(`${API_URL}/posts/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleJsonResponse(response);
};

export const deletePost = async (id) => {
  const response = await fetch(`${API_URL}/posts/${id}`, {
    method: 'DELETE',
  });
  return handleJsonResponse(response);
};

export const uploadPostPhotoAPI = async (file) => {
  const formData = new FormData();
  formData.append('photo', file);

  const response = await fetch(`${API_URL}/posts/upload/photo`, {
    method: 'POST',
    body: formData,
  });
  return handleJsonResponse(response);
};

export const uploadPostVideoAPI = async (file) => {
  const formData = new FormData();
  formData.append('video', file);

  const response = await fetch(`${API_URL}/posts/upload/video`, {
    method: 'POST',
    body: formData,
  });
  return handleJsonResponse(response);
};

// Expenses CRUD operations
export const getExpenses = async (archived = false) => {
  const response = await fetch(`${API_URL}/expenses?archived=${archived}`);
  return handleJsonResponse(response);
};

export const resetExpenses = async () => {
  const response = await fetch(`${API_URL}/expenses/reset`, {
    method: 'POST',
  });
  return handleJsonResponse(response);
};

export const createExpense = async (data) => {
  const response = await fetch(`${API_URL}/expenses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleJsonResponse(response);
};

export const updateExpense = async (id, data) => {
  const response = await fetch(`${API_URL}/expenses/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleJsonResponse(response);
};

export const deleteExpense = async (id) => {
  const response = await fetch(`${API_URL}/expenses/${id}`, {
    method: 'DELETE',
  });
  return handleJsonResponse(response);
};

// Category operations
export const getExpensesCategories = async () => {
  const response = await fetch(`${API_URL}/expenses/categories`);
  return handleJsonResponse(response);
};

export const createExpensesCategory = async (data) => {
  const response = await fetch(`${API_URL}/expenses/categories`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleJsonResponse(response);
};

export const deleteExpensesCategory = async (id) => {
  const response = await fetch(`${API_URL}/expenses/categories/${id}`, {
    method: 'DELETE',
  });
  return handleJsonResponse(response);
};

// Supplier operations
export const getExpensesSuppliers = async () => {
  const response = await fetch(`${API_URL}/expenses/suppliers`);
  return handleJsonResponse(response);
};

export const createExpensesSupplier = async (data) => {
  const response = await fetch(`${API_URL}/expenses/suppliers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleJsonResponse(response);
};

export const deleteExpensesSupplier = async (id) => {
  const response = await fetch(`${API_URL}/expenses/suppliers/${id}`, {
    method: 'DELETE',
  });
  return handleJsonResponse(response);
};

// Summary & analytics operations
export const getExpensesSummary = async () => {
  const response = await fetch(`${API_URL}/expenses/summary`);
  return handleJsonResponse(response);
};

// Booking operations
export const getBookings = async (workplaceId = '') => {
  const url = workplaceId ? `${API_URL}/bookings?workplaceId=${workplaceId}` : `${API_URL}/bookings`;
  const response = await fetch(url);
  return handleJsonResponse(response);
};

export const getPatientBookings = async (patientId) => {
  const response = await fetch(`${API_URL}/bookings?patientId=${patientId}`);
  return handleJsonResponse(response);
};

export const createBooking = async (data) => {
  const response = await fetch(`${API_URL}/bookings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleJsonResponse(response);
};

export const updateBooking = async (id, data) => {
  const response = await fetch(`${API_URL}/bookings/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleJsonResponse(response);
};

export const deleteBooking = async (id) => {
  const response = await fetch(`${API_URL}/bookings/${id}`, {
    method: 'DELETE',
  });
  return handleJsonResponse(response);
};

export const getBookingCauses = async () => {
  const response = await fetch(`${API_URL}/bookings/causes`);
  return handleJsonResponse(response);
};

export const createBookingCause = async (data) => {
  const response = await fetch(`${API_URL}/bookings/causes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleJsonResponse(response);
};

export const getPatients = async () => {
  const response = await fetch(`${API_URL}/patients`);
  return handleJsonResponse(response);
};

export const getPatientById = async (id) => {
  const response = await fetch(`${API_URL}/patients/${id}`);
  return handleJsonResponse(response);
};

export const createPatient = async (data) => {
  const response = await fetch(`${API_URL}/patients`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleJsonResponse(response);
};

export const updatePatient = async (id, data) => {
  const response = await fetch(`${API_URL}/patients/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleJsonResponse(response);
};

export const deletePatient = async (id) => {
  const response = await fetch(`${API_URL}/patients/${id}`, { method: 'DELETE' });
  return handleJsonResponse(response);
};

export const getPatientCities = async () => {
  const response = await fetch(`${API_URL}/patients/cities`);
  return handleJsonResponse(response);
};

export const createPatientCity = async (data) => {
  const response = await fetch(`${API_URL}/patients/cities`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleJsonResponse(response);
};

// ── Services APIs ──────────────────────────────────────────────────────────

export const getServices = async () => {
  const response = await fetch(`${API_URL}/services`);
  return handleJsonResponse(response);
};

export const createService = async (data) => {
  const response = await fetch(`${API_URL}/services`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleJsonResponse(response);
};

export const updateService = async (id, data) => {
  const response = await fetch(`${API_URL}/services/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleJsonResponse(response);
};

export const deleteService = async (id) => {
  const response = await fetch(`${API_URL}/services/${id}`, { method: 'DELETE' });
  return handleJsonResponse(response);
};

export const getServiceCategories = async () => {
  const response = await fetch(`${API_URL}/services/categories`);
  return handleJsonResponse(response);
};

export const createServiceCategory = async (data) => {
  const response = await fetch(`${API_URL}/services/categories`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleJsonResponse(response);
};

export const deleteServiceCategory = async (id) => {
  const response = await fetch(`${API_URL}/services/categories/${id}`, { method: 'DELETE' });
  return handleJsonResponse(response);
};

export const getDiagnoses = async () => {
  const response = await fetch(`${API_URL}/services/diagnoses/list`);
  return handleJsonResponse(response);
};

export const createDiagnosis = async (data) => {
  const response = await fetch(`${API_URL}/services/diagnoses/list`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleJsonResponse(response);
};

export const updateDiagnosis = async (id, data) => {
  const response = await fetch(`${API_URL}/services/diagnoses/list/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleJsonResponse(response);
};

export const deleteDiagnosis = async (id) => {
  const response = await fetch(`${API_URL}/services/diagnoses/list/${id}`, { method: 'DELETE' });
  return handleJsonResponse(response);
};

// ── Medical APIs ──────────────────────────────────────────────────────────

export const getMedicalDictionary = async (category) => {
  const response = await fetch(`${API_URL}/medical/dict/${category}`);
  return handleJsonResponse(response);
};

export const getPatientMedical = async (patientId) => {
  const response = await fetch(`${API_URL}/medical/patient/${patientId}`);
  return handleJsonResponse(response);
};

export const updatePatientMedicalCategory = async (patientId, category, data) => {
  const response = await fetch(`${API_URL}/medical/patient/${patientId}/${category}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleJsonResponse(response);
};

// ── Dental APIs ──────────────────────────────────────────────────────────

export const getPatientDentalRecords = async (patientId) => {
  const response = await fetch(`${API_URL}/dental/${patientId}`);
  return handleJsonResponse(response);
};

export const getPatientInvoices = async (patientId) => {
  const response = await fetch(`${API_URL}/dental/${patientId}/invoices`);
  return handleJsonResponse(response);
};

export const addInvoicePayment = async (invoiceId, data) => {
  const response = await fetch(`${API_URL}/dental/invoices/${invoiceId}/payments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleJsonResponse(response);
};

export const uploadPatientPhotoAPI = async (patientId, file) => {
  const formData = new FormData();
  formData.append('photo', file);
  const response = await fetch(`${API_URL}/dental/${patientId}/photos`, {
    method: 'POST',
    body: formData,
  });
  return handleJsonResponse(response);
};

export const deletePatientPhoto = async (photoId) => {
  const response = await fetch(`${API_URL}/dental/photos/${photoId}`, { method: 'DELETE' });
  return handleJsonResponse(response);
};

export const getPatientTretSessions = async (patientId) => {
  const response = await fetch(`${API_URL}/dental/${patientId}/tret-sessions`);
  return handleJsonResponse(response);
};




export const getPatientDiagnosesPatient = async (patientId) => {
  const response = await fetch(`${API_URL}/dental/${patientId}/diagnoses-patient`);
  return handleJsonResponse(response);
};

export const getPatientPrescriptions = async (patientId) => {
  const response = await fetch(`${API_URL}/dental/${patientId}/prescriptions`);
  return handleJsonResponse(response);
};

// ── Chat APIs ──────────────────────────────────────────────────────────────────

export const getChatMessages = async (date) => {
  const response = await fetch(`${API_URL}/chat/messages?date=${encodeURIComponent(date)}`);
  return handleJsonResponse(response);
};

export const getChatDays = async () => {
  const response = await fetch(`${API_URL}/chat/days`);
  return handleJsonResponse(response);
};

export const sendChatMessage = async (data) => {
  const response = await fetch(`${API_URL}/chat/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleJsonResponse(response);
};

export const markChatRead = async (readerRole) => {
  const response = await fetch(`${API_URL}/chat/mark-read`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ readerRole }),
  });
  return handleJsonResponse(response);
};

export const getChatUnreadCount = async (role) => {
  const response = await fetch(`${API_URL}/chat/unread-count?role=${encodeURIComponent(role)}`);
  return handleJsonResponse(response);
};
