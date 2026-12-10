"""Juju Dashboard documentation configuration (Canonical Sphinx Stack 3.0)."""

import datetime
import json
import os
from pathlib import Path

project = "Juju Dashboard"
author = "Canonical Ltd."
copyright = str(datetime.date.today().year)

# Read the app version from the same checkout as the manual. Only a matching
# Dashboard tag identifies a released build; main and PR previews do not.
repo = Path(__file__).resolve().parents[1]
release = json.loads((repo / "package.json").read_text(encoding="utf-8"))["version"]
git_identifier = os.environ.get("READTHEDOCS_GIT_IDENTIFIER", "")
publish_release = (
    os.environ.get("READTHEDOCS_VERSION_TYPE") == "tag"
    and git_identifier == f"v{release}"
)
version = release if publish_release else "development"
html_title = f"{project} documentation ({version})"

html_theme = "ulwazi"
html_static_path = ["_static", "../src/static/images/logo/logo-mark.svg"]
html_css_files = ["juju-header.css", "figures.css"]
html_context = {
    "author": author,
    "github_url": "https://github.com/canonical/juju-dashboard",
    "discourse": "https://discourse.charmhub.io/",
    "product_tag": "_static/logo-mark.svg",
    "feedback": True,
    "default_source_extension": ".md",
    # Ulwazi appends this to the product name in the footer.
    "version": release if publish_release else "",
    "license": {
        "name": "GNU LGPL v3",
        "url": "https://github.com/canonical/juju-dashboard/blob/main/LICENSE.md",
    },
}

html_baseurl = os.environ.get("READTHEDOCS_CANONICAL_URL", "")
ogp_site_url = html_baseurl
ogp_site_name = project
sitemap_url_scheme = "{link}"
sitemap_excludes = ["404/", "genindex/", "search/"]
if html_baseurl:
    markdown_http_base = html_baseurl

extensions = [
    "ulwazi",
    "myst_parser",
    "sphinx_design",
    "sphinx_rerediraffe",
    "sphinxcontrib.jquery",
    "sphinxext.opengraph",
    "sphinx_config_options",
    "sphinx_llm.txt",
    "sphinx_modern_pdf_style",
    "sphinx_related_links",
    "sphinx_roles",
    "sphinx_terminal",
    "sphinx_youtube_links",
    "sphinxcontrib.cairosvgconverter",
    "sphinx.ext.intersphinx",
]
if html_baseurl:
    extensions.append("sphinx_sitemap")

intersphinx_mapping = {
    "juju": ("https://canonical.com/juju/docs/juju-cli/4.1/", None),
    "juju36": ("https://canonical.com/juju/docs/juju-cli/3.6/", None),
    "jaas": ("https://canonical.com/juju/docs/jaas/latest/", None),
    "multipass": ("https://canonical.com/multipass/docs/latest/", None),
    "k8s": ("https://documentation.ubuntu.com/canonical-kubernetes/latest/", None),
}

exclude_patterns = [
    ".venv*",
    "_build",
    "_dev",
]
myst_heading_anchors = 4
myst_enable_extensions = ["colon_fence", "substitution"]
myst_substitutions = {"dashboard_doc_version": version}
rediraffe_redirects = "redirects.txt"
rediraffe_dir_only = True
llms_txt_description = "Documentation for the Juju Dashboard and its deployment charms."
llms_txt_full_build = True
llms_txt_suppress_unknown_node_warnings = True
set_modern_pdf_config = True


def _set_header_logo(app, _pagename, _templatename, context, _doctree):
    """Resolve Ulwazi's header logo relative to the generated page."""
    pathto = context["pathto"]
    context["logo_img_URL"] = pathto(context["product_tag"], resource=True)
    context["logo_link_URL"] = pathto(app.config.root_doc)
    context["logo_title"] = project


def setup(app):
    app.connect("html-page-context", _set_header_logo)
    return {"parallel_read_safe": True, "parallel_write_safe": True}
