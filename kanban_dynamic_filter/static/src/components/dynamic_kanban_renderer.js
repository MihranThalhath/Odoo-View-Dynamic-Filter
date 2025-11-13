/** @odoo-module **/

import {KanbanRenderer} from "@web/views/kanban/kanban_renderer";
import {onWillStart, onMounted, mount} from "@odoo/owl";
import {useService} from "@web/core/utils/hooks";
import {KanbanDynamicFilterGroup} from "./dynamic_filter_group";
import {patch} from "@web/core/utils/patch";

patch(KanbanRenderer.prototype, {
    setup() {
        super.setup(...arguments);
        this.orm = useService("orm");
        Object.assign(this.state, {
            filterConfig: null,
            viewId: this.env.config.viewId,
            filterFields: [],
            selectedFilters: {},
        });
        onWillStart(async () => {
            await this._loadFilterConfig();
        });
        onMounted(() => {
            if (this.__owl__ && this.__owl__.parent) {
                const el = this.__owl__.bdom.el;
                if (el && this.state?.filterFields?.length > 0) {
                    let container = el.closest(".o_content") || el.parentElement;
                    let filterDiv = container.querySelector(".o_kanban_dynamic_filter_wrapper");

                    if (!filterDiv) {
                        filterDiv = document.createElement("div");
                        filterDiv.className = "o_kanban_dynamic_filter_wrapper";
                        if (container.firstChild) {
                            container.insertBefore(filterDiv, container.firstChild);
                        } else {
                            container.appendChild(filterDiv);
                        }
                        el.classList.add("has-dynamic-filters");

                        // The decision to mount the filters like this to the view was made after lots of testing.
                        // My initial idea was to inherit the KanbanRenderer and then xpath the filter component in.
                        // However, many models including crm.lead, project.project etc. inherit the KanbanRenderer
                        // as primary extension mode. This causes our filter component to not show up for these models
                        // and thus leading to errors saying the filter config is missing.
                        // Another option was to inherit each models KanbanRenderer individually, but that would lead to
                        // a huge amount of code duplication, maintenance issues and also the extra work.
                        // Mounting the filter component like this ensures it works across all kanban views without any
                        // extra work.
                        mount(KanbanDynamicFilterGroup, filterDiv, {
                            props: {
                                filterFields: this.state.filterFields,
                                onFilterValueSelected: this.onFilterValueSelected.bind(this),
                            },
                            env: this.env,
                        });
                    }
                }
            }
        });
    },

    async _loadFilterConfig() {
        const viewId = this.state.viewId;
        if (!viewId) return;
        const modelName = await this.orm.call("kanban.filter.config", "action_get_model_name_from_kanban_view_id", [
            viewId,
        ]);
        if (!modelName) return;

        const configs = await this.orm.searchRead(
            "kanban.filter.config",
            [
                ["model_name", "=", modelName],
                ["active", "=", true],
            ],
            ["id", "filter_field_ids"]
        );

        if (configs && configs.length > 0) {
            const config = configs[0];
            const fields = await this.orm.searchRead(
                "kanban.filter.config.field",
                [["config_id", "=", config.id]],
                ["name", "field_name", "field_type", "comodel_name"]
            );

            this.state.filterConfig = config;
            this.state.filterFields = fields;
        }
    },

    onFilterValueSelected(fieldName, value) {
        this.state.selectedFilters[fieldName] = {
            id: value.id,
            name: value.name || value.display_name,
        };
        this._updateDomain();
    },

    _updateDomain() {
        if (!this.env.searchModel) return;
        const domain = [];
        const filterDescriptions = [];

        for (const [fieldName, value] of Object.entries(this.state.selectedFilters)) {
            if (value && value.id) {
                const fieldConfig = this.state.filterFields.find((f) => f.field_name === fieldName);
                if (fieldConfig) {
                    if (fieldConfig.field_type === "many2many") {
                        domain.push([fieldName, "in", [value.id]]);
                    } else {
                        domain.push([fieldName, "=", value.id]);
                    }
                    filterDescriptions.push(`${fieldConfig.name}: ${value.name}`);
                }
            }
        }

        // Clear existing filters and apply new ones
        if (domain.length > 0) {
            this.env.searchModel.facets.forEach((facet) => {
                this.env.searchModel.deactivateGroup(facet.groupId);
            });

            this.env.searchModel.createNewFilters([
                {
                    description: filterDescriptions.join(", "),
                    domain: domain,
                    type: "filter",
                },
            ]);
        } else {
            this.env.searchModel.facets.forEach((facet) => {
                this.env.searchModel.deactivateGroup(facet.groupId);
            });
        }
    },
});
