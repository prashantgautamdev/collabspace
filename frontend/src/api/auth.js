import client from "./client";

/** Register a new account. Backend returns a JWT immediately (no separate verify step). */
export async function registerUser({ email, username, password, full_name, primary_role }) {
  const { data } = await client.post("/api/auth/register", {
    email,
    username,
    password,
    full_name,
    primary_role,
  });
  return data; // { access_token, token_type }
}

/** Login uses OAuth2 form-encoded body to match FastAPI's OAuth2PasswordRequestForm. */
export async function loginUser({ email, password }) {
  const form = new URLSearchParams();
  form.append("username", email); // backend treats "username" field as email
  form.append("password", password);

  const { data } = await client.post("/api/auth/login", form, {
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
  });
  return data;
}

export async function fetchMe() {
  const { data } = await client.get("/api/auth/me");
  return data;
}
