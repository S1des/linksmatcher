from collections import defaultdict

from sqlalchemy import bindparam, text

from .domain_utils import domain_variants, normalize_domain


SOURCE_CONFIG = {
    "adsy": {
        "label": "Adsy",
        "table": "adsy_new_datas",
        "domain_column": "domain",
        "columns": [
            "id",
            "domain",
            "site_id",
            "external_url",
            "content_placement_raw",
            "writing_placement_raw",
            "ahrefs_organic_traffic_raw",
            "moz_da",
            "semrush_as",
            "ahrefs_dr",
            "language",
            "country",
            "categories",
            "link_attribution_type",
        ],
    },
    "collaborator": {
        "label": "Collaborator",
        "table": "collaborator_new_datas",
        "domain_column": "domain",
        "columns": [
            "id",
            "page",
            "site",
            "domain",
            "url",
            "external_url",
            "rating",
            "reviews",
            "subject",
            "traffic_value",
            "dr",
            "ur",
            "backlinks",
            "domain_age",
            "site_type",
            "country",
            "language",
            "speed",
            "links",
            "link_type",
            "advertising_mark",
            "percent_index",
            "ahrefs_traffic",
            "da_moz",
            "price_publication_raw",
            "price_spelling_raw",
        ],
    },
    "linksmanagement": {
        "label": "LinksManagement",
        "table": "linksmanagement_datas",
        "domain_column": "domain",
        "columns": [
            "id",
            "domain",
            "page_id",
            "page_url",
            "page_user_cost",
            "page_user_cost_permanent",
            "page_full_cost",
            "page_full_cost_permanent",
            "page_param_sb",
            "page_param_ol",
            "site_seomoz_domain_authority",
            "page_seomoz_rank_autority",
            "category_name",
            "iso",
            "page_language",
            "site_placement_percent",
            "site_id",
        ],
    },
    "linksmanagement_guest_post": {
        "label": "LinksManagement Guest Post",
        "table": "linksmanagement_guest_post_datas",
        "domain_column": "domain",
        "columns": [
            "id",
            "domain",
            "site_id",
            "site_url",
            "site_cost",
            "full_cost",
            "site_seomoz_domain_authority",
            "organic_traffic",
            "domain_rate",
            "authority_score",
            "spam_score",
            "category_name",
            "iso",
            "site_language",
            "publisher_completion_rate",
            "google_news",
            "nofollow_link_only",
            "links_number",
        ],
    },
}


def all_lookup_values(domains):
    values = set()
    for domain in domains:
        values.update(domain_variants(domain))
    return sorted(values)


def row_to_dict(row):
    data = dict(row._mapping)
    for key, value in list(data.items()):
        if hasattr(value, "isoformat"):
            data[key] = value.isoformat()
        elif value is not None:
            data[key] = str(value)
    data["_match_domain"] = normalize_domain(data.get("domain"))
    return data


def fetch_source(db, source_key, domains):
    config = SOURCE_CONFIG[source_key]
    lookup_values = all_lookup_values(domains)
    if not lookup_values:
        return []

    columns = ", ".join(f"`{column}`" for column in config["columns"])
    table = config["table"]
    domain_column = config["domain_column"]
    sql = text(
        f"""
        SELECT {columns}
        FROM `{table}`
        WHERE `{domain_column}` IN :domains
        ORDER BY `{domain_column}`, `id`
        """
    ).bindparams(bindparam("domains", expanding=True))

    return [row_to_dict(row) for row in db.execute(sql, {"domains": lookup_values})]


def match_domains(db, domains):
    normalized = []
    seen = set()
    for domain in domains:
        normalized_domain = normalize_domain(domain)
        if normalized_domain and normalized_domain not in seen:
            seen.add(normalized_domain)
            normalized.append(normalized_domain)

    results = {}
    grouped = defaultdict(lambda: {key: 0 for key in SOURCE_CONFIG})

    for source_key in SOURCE_CONFIG:
        rows = fetch_source(db, source_key, normalized)
        results[source_key] = rows
        for row in rows:
            match_domain = row.get("_match_domain")
            if match_domain:
                grouped[match_domain][source_key] += 1

    counts = {source: len(rows) for source, rows in results.items()}
    return {
        "inputs": normalized,
        "counts": counts,
        "summary": [{"domain": domain, **grouped[domain]} for domain in normalized],
        "sources": [
            {"key": key, "label": config["label"], "columns": config["columns"]}
            for key, config in SOURCE_CONFIG.items()
        ],
        "results": results,
    }
