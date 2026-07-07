import re
from urllib.parse import urlparse


DOMAIN_RE = re.compile(r"^[a-z0-9.-]+\.[a-z]{2,}$", re.I)


def normalize_domain(value):
    if value is None:
        return ""
    raw = str(value).strip().strip('"').strip("'")
    if not raw:
        return ""

    if "://" not in raw and not raw.startswith("//"):
        candidate = f"//{raw}"
    else:
        candidate = raw

    parsed = urlparse(candidate)
    host = parsed.netloc or parsed.path.split("/", 1)[0]
    host = host.split("@")[-1].split(":")[0].strip().lower()
    if host.startswith("www."):
        host = host[4:]
    host = host.rstrip(".")
    return host if DOMAIN_RE.match(host) else ""


def domain_variants(domain):
    domain = normalize_domain(domain)
    if not domain:
        return []
    variants = {domain, f"www.{domain}"}
    return sorted(variants)


def parse_text_domains(text):
    domains = []
    seen = set()
    for token in re.split(r"[\s,;，；]+", text or ""):
        domain = normalize_domain(token)
        if domain and domain not in seen:
            seen.add(domain)
            domains.append(domain)
    return domains
