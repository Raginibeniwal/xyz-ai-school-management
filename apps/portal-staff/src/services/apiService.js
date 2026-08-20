// apiService.js
// Staff Portal API service

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:4000/api";

class ApiError extends Error {
  constructor(message, status, code) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

function getAuthToken() {
  const token = localStorage.getItem("xyz_ai_token");

  if (!token) {
    throw new ApiError(
      "You are not signed in.",
      401,
      "NO_TOKEN"
    );
  }

  return token;
}

async function request(
  path,
  {
    method = "GET",
    body,
    requiresAuth = true,
  } = {}
) {
  const headers = {
    "Content-Type": "application/json",
  };

  if (requiresAuth) {
    headers.Authorization =
      `Bearer ${getAuthToken()}`;
  }

  let response;

  try {
    response = await fetch(
      `${API_BASE_URL}${path}`,
      {
        method,
        headers,
        body: body
          ? JSON.stringify(body)
          : undefined,
      }
    );
  } catch (error) {
    throw new ApiError(
      "Network error — unable to reach the server.",
      0,
      "NETWORK_ERROR"
    );
  }

  let data;

  try {
    data = await response.json();
  } catch {
    throw new ApiError(
      "Received an invalid response from the server.",
      response.status,
      "BAD_RESPONSE"
    );
  }

  if (!response.ok) {
    throw new ApiError(
      data?.error?.message ||
        "Request failed.",
      response.status,
      data?.error?.code ||
        "UNKNOWN_ERROR"
    );
  }

  return data;
}


/* =========================
   AUTH
========================= */

export async function mockLogin({
  userId,
  role,
  scopeId = null,
  name,
}) {
  const data = await request(
    "/auth/mock-login",
    {
      method: "POST",
      requiresAuth: false,
      body: {
        userId,
        role,
        scopeId,
        name,
      },
    }
  );

  localStorage.setItem(
    "xyz_ai_token",
    data.token
  );

  return data;
}


/* =========================
   ATTENDANCE
========================= */

export async function getAttendance(
  studentId
) {
  if (!studentId) {
    throw new ApiError(
      "Student ID is required.",
      400,
      "MISSING_STUDENT_ID"
    );
  }

  return request(
    `/attendance/${studentId}`
  );
}


/*
 * Staff / Management only.
 */
export async function updateAttendance({
  studentId,
  date,
  status,
  className,
}) {
  if (!studentId) {
    throw new ApiError(
      "Student ID is required.",
      400,
      "MISSING_STUDENT_ID"
    );
  }

  if (!date) {
    throw new ApiError(
      "Date is required.",
      400,
      "MISSING_DATE"
    );
  }

  if (!status) {
    throw new ApiError(
      "Attendance status is required.",
      400,
      "MISSING_STATUS"
    );
  }

  return request(
    "/attendance",
    {
      method: "POST",
      body: {
        studentId,
        date,
        status,
        class: className,
      },
    }
  );
}


/* =========================
   GRADES
========================= */

export async function getGrades(
  studentId
) {
  if (!studentId) {
    throw new ApiError(
      "Student ID is required.",
      400,
      "MISSING_STUDENT_ID"
    );
  }

  return request(
    `/grades/${studentId}`
  );
}


/*
 * Staff / Management only.
 *
 * Backend endpoint:
 * POST /api/grades
 */
export async function updateGrade({
  studentId,
  subject,
  score,
  grade,
}) {
  if (!studentId) {
    throw new ApiError(
      "Student ID is required.",
      400,
      "MISSING_STUDENT_ID"
    );
  }

  if (!subject) {
    throw new ApiError(
      "Subject is required.",
      400,
      "MISSING_SUBJECT"
    );
  }

  if (
    score === "" ||
    score === undefined ||
    score === null
  ) {
    throw new ApiError(
      "Score is required.",
      400,
      "MISSING_SCORE"
    );
  }

  if (!grade) {
    throw new ApiError(
      "Grade is required.",
      400,
      "MISSING_GRADE"
    );
  }

  return request(
    "/grades",
    {
      method: "POST",
      body: {
        studentId,
        subject,
        score: Number(score),
        grade,
      },
    }
  );
}


/* =========================
   AI CHAT
========================= */

export async function sendChatMessage({
  message,
  sessionId,
  language = "en-US",
}) {
  if (!message?.trim()) {
    throw new ApiError(
      "Message cannot be empty.",
      400,
      "EMPTY_MESSAGE"
    );
  }

  if (!sessionId) {
    throw new ApiError(
      "Session ID is required.",
      400,
      "MISSING_SESSION"
    );
  }

  return request(
    "/chat",
    {
      method: "POST",
      body: {
        message,
        sessionId,
        language,
      },
    }
  );
}


export { ApiError };