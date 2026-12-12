const isProd = process.env.NODE_ENV === 'production';

// Login/register par set hoti hai, logout par isi se clear hoti hai
export const cookieOptions = {
  httpOnly: true,                      // JS se padhi nahi ja sakti
  secure: isProd,                      // production mein sirf HTTPS
  sameSite: isProd ? 'none' : 'lax',   // frontend alag domain par ho to 'none'
  maxAge: 24 * 60 * 60 * 1000,         // 1 din (JWT ke barabar)
};