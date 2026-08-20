const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:4000/api";

class ApiError extends Error {
  constructor(message, status, code) {
    super(message);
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
  } catch {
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
      "Invalid response from server.",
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

export async function sendChatMessage({
  message,
  sessionId,
  language,
}) {
  if (!message?.trim()) {
    throw new ApiError(
      "Message cannot be empty.",
      400,
      "EMPTY_MESSAGE"
    );
  }

  return request("/chat", {
    method: "POST",
    body: {
      message,
      sessionId,
      language,
    },
  });
}

export async function mockLogin({
  userId,
  role,
  scopeId,
  name,
}) {
  const data = await request(
    "/auth/mock-login",
    {
      method: "POST",
      body: {
        userId,
        role,
        scopeId,
        name,
      },
      requiresAuth: false,
    }
  );

  localStorage.setItem(
    "xyz_ai_token",
    data.token
  );

  return data;
}

/* =========================
   MANAGEMENT STUDENTS
   ========================= */

export async function getStudents() {
  return request("/students");
}

export async function addStudent(student) {
  return request("/students", {
    method: "POST",
    body: student,
  });
}

export async function updateStudent(
  studentId,
  student
) {
  return request(
    `/students/${studentId}`,
    {
      method: "PUT",
      body: student,
    }
  );
}

export async function updateGrade({
  studentId,
  subject,
  score,
  grade,
}) {
  return request(
    `/students/${studentId}/grades`,
    {
      method: "PUT",
      body: {
        subject,
        score,
        grade,
      },
    }
  );
}

/* =========================
   ATTENDANCE
   ========================= */

export async function updateAttendance({
  studentId,
  date,
  status,
  className,
}) {
  return request("/attendance", {
    method: "POST",
    body: {
      studentId,
      date,
      status,
      class: className,
    },
  });
}

export async function getAttendance(
  studentId
) {
  return request(
    `/attendance/${studentId}`
  );
}

export async function getGrades(
  studentId
) {
  return request(
    `/grades/${studentId}`
  );
}

export { ApiError };