def build_role_filter(role: str) -> dict:
    # Match only documents whose allowed_roles include the caller's own role.
    # Admins are not special-cased here: every document is tagged with "Admin"
    # in allowed_roles, so an Admin caller already matches everything. Adding
    # "Admin" for non-admin callers would match *every* document and defeat
    # role-based access control entirely.
    return {"allowed_roles": {"$in": [role]}}

