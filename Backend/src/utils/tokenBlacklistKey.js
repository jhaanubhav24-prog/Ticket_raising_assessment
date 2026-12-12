import { createHash } from 'node:crypto';

const tokenBlacklistKey = (token) =>
    `invalid-token:${createHash('sha256').update(token).digest('hex')}`;

export default tokenBlacklistKey;
