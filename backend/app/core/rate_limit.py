import time
import math
from typing import Dict, Tuple, Optional
from threading import Lock

class RateLimiter:
    def __init__(self):
        # Maps key (IP or user_id) to list of request timestamps:
        # { key: [timestamp1, timestamp2, ...] }
        self.requests: Dict[str, list] = {}
        # Maps key (IP or email) to (failed_attempts_count, last_failed_timestamp)
        # { key: (attempts, last_time) }
        self.auth_backoffs: Dict[str, Tuple[int, float]] = {}
        self.lock = Lock()

    def clean_old_requests(self, key: str, window: int, now: float):
        if key in self.requests:
            self.requests[key] = [t for t in self.requests[key] if now - t < window]
            if not self.requests[key]:
                del self.requests[key]

    def check_public_limit(self, ip: str, window: int, max_requests: int) -> int:
        """Check rate limit for a public endpoint (tracked by IP).
        Returns number of seconds to wait, or 0 if allowed.
        """
        now = time.time()
        with self.lock:
            self.clean_old_requests(ip, window, now)
            reqs = self.requests.get(ip, [])
            if len(reqs) >= max_requests:
                oldest = reqs[0]
                retry_after = int(math.ceil(window - (now - oldest)))
                return max(1, retry_after)
            self.requests.setdefault(ip, []).append(now)
            return 0

    def check_authed_limit(self, user_id: str, window: int, max_requests: int) -> int:
        """Check rate limit for an authenticated action (tracked by user_id).
        Returns number of seconds to wait, or 0 if allowed.
        """
        now = time.time()
        with self.lock:
            self.clean_old_requests(user_id, window, now)
            reqs = self.requests.get(user_id, [])
            if len(reqs) >= max_requests:
                oldest = reqs[0]
                retry_after = int(math.ceil(window - (now - oldest)))
                return max(1, retry_after)
            self.requests.setdefault(user_id, []).append(now)
            return 0

    def check_auth_limit(
        self,
        ip: str,
        email: Optional[str],
        ip_window: int,
        ip_max: int,
        base_backoff: float,
        max_backoff: float
    ) -> Tuple[int, int]:
        """Check rate limit for auth endpoints.
        Combines per-IP rate limiting and per-account (email) exponential backoff.
        Returns (retry_after, backoff_seconds). retry_after > 0 means blocked.
        """
        now = time.time()
        with self.lock:
            # 1. Per-IP window check
            ip_key = f"auth_ip:{ip}"
            self.clean_old_requests(ip_key, ip_window, now)
            ip_reqs = self.requests.get(ip_key, [])
            if len(ip_reqs) >= ip_max:
                oldest = ip_reqs[0]
                retry_after = int(math.ceil(ip_window - (now - oldest)))
                return max(1, retry_after), 0

            # 2. Per-account / IP exponential backoff check
            backoff_keys = [f"backoff_ip:{ip}"]
            if email:
                backoff_keys.append(f"backoff_email:{email.lower()}")

            max_wait_needed = 0
            for b_key in backoff_keys:
                if b_key in self.auth_backoffs:
                    attempts, last_time = self.auth_backoffs[b_key]
                    if attempts > 0:
                        # Exponential backoff formula: base_backoff * (2 ^ (attempts - 1))
                        wait_duration = base_backoff * (2 ** (attempts - 1))
                        wait_duration = min(wait_duration, max_backoff)
                        elapsed = now - last_time
                        if elapsed < wait_duration:
                            remaining = int(math.ceil(wait_duration - elapsed))
                            if remaining > max_wait_needed:
                                max_wait_needed = remaining

            if max_wait_needed > 0:
                return max_wait_needed, max_wait_needed

            # Record successful check timestamp
            self.requests.setdefault(ip_key, []).append(now)
            return 0, 0

    def record_auth_failure(self, ip: str, email: Optional[str]):
        """Increments failed auth attempts for exponential backoff."""
        now = time.time()
        with self.lock:
            backoff_keys = [f"backoff_ip:{ip}"]
            if email:
                backoff_keys.append(f"backoff_email:{email.lower()}")

            for b_key in backoff_keys:
                attempts, last_time = self.auth_backoffs.get(b_key, (0, 0.0))
                self.auth_backoffs[b_key] = (attempts + 1, now)

    def record_auth_success(self, ip: str, email: Optional[str]):
        """Resets failed auth attempts upon successful authentication."""
        with self.lock:
            backoff_keys = [f"backoff_ip:{ip}"]
            if email:
                backoff_keys.append(f"backoff_email:{email.lower()}")

            for b_key in backoff_keys:
                if b_key in self.auth_backoffs:
                    del self.auth_backoffs[b_key]

# Export global instance
rate_limiter = RateLimiter()
