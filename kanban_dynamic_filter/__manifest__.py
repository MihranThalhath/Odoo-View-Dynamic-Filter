{
    "name": "Dynamic Kanban Filters",
    "version": "18.0.1.0.0",
    "summary": "Configure dynamic filters for any kanban view",
    "author": "Mihran Thalhath",
    "website": "https://www.mihranthalhath.com",
    "license": "AGPL-3",
    "category": "Web",
    "depends": [
        "web",
        "base",
    ],
    "data": [
        "security/ir.model.access.csv",
        "views/kanban_filter_config_views.xml",
    ],
    "assets": {
        "web.assets_backend": [
            "kanban_dynamic_filter/static/**/*.js",
            "kanban_dynamic_filter/static/**/*.scss",
        ],
    },
    "images": ["static/description/images/kanban_view_filter_19.png"],
    "installable": True,
    "auto_install": False,
    "application": False,
}
