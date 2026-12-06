// ====================================
// Defining navigation and Page titles
// ====================================

import {
    getAvailableWorkspaces,
    getCurrentEmployeeState
} from "../auth/authState.js";

import { formatFieldName } from "./utils/textFormatHelper.js";


// ==================================================
// WORKSPACE CONFIGURATION
// ==================================================

const workspaceNavigation = {
    employee: {
        label: "Employee Workspace",
        page: "employee-home"
    },

    processing: {
        label: "HR Processing Workspace",
        page: "processing-home"
    },

    authorized_staff: {
        label: "Authorized Staff Workspace",
        page: "authorized-home"
    },

    manager: {
        label: "Management Workspace",
        page: "manager-home"
    }
};


const navigation = {
    employee: {
        title: "All Things HR | Employees",
        links: [
            {
                page: "employee-home",
                label: "Employee Portal"
            },
            {
                page: "my-requests",
                label: "My Requests"
            },
            {
                page: "submit-request",
                label: "Submit New Request"
            },
        ]
    },
    processing: {
        title: "All Things HR | Processing",

        links: [
            {
                page: "processing-home",
                label: "Processing Home"
            },
            {
                page: "assigned-requests",
                label: "My Assigned Requests"
            },

        ]
    },
    authorized_staff: {
        title: "All Things HR | Authorized Staff",

        links: [
            {
                page: "authorized-home",
                label: "Authorized Staff Home"
            },
            {
                page: "new-requests",
                label: "New Requests"
            },
            {
                page: "email-intake",
                label: "Simulated Email Intake"
            },
            {
                page: "unassigned-requests",
                label: "Unassigned Requests"
            },
            // {
            //     page: "confidential",
            //     label: "Confidential Requests"
            // },
            {
                page: "active-requests",
                label: "All Active Requests"
            }
        ]
    },
    manager: {
        title: "All Things HR | Management",

        links: [
            {
                page: "manager-home",
                label: "Management Home"
            },
            {
                page: "pending-approvals",
                label: "Pending Approval Requests"
            },
            {
                page: "my-team",
                label: "My Team"
            },
        ]
    },
};

// Function for dynamically loading page title and navigation links based on user type
export async function loadNavigation(section) {

    // Retrieve currently available workspaces.
    const availableWorkspaces =
        getAvailableWorkspaces();

    const employee =
        getCurrentEmployeeState();

    const headerTitle =
        document.getElementById("page-title");

    const hamburgerMenu =
        document.getElementById("hamburger-menu");

    const identityBanner =
        document.getElementById("workspace-identity");


    // ==================================================
    // WORKSPACE IDENTITY BANNER
    // ==================================================

    if (identityBanner) {

        if (section === "default-landing") {

            // Hide and clear the identity banner on the Landing Page.
            identityBanner.hidden = true;
            identityBanner.replaceChildren();

        } else {

            // Create the identity banner structure.
            identityBanner.innerHTML = `
            <div class="workspace-identity-content">
                <span id="welcome-message"></span>
                <span id="employee-identity"></span>
            </div>
        `;

            const welcomeMessage =
                identityBanner.querySelector("#welcome-message");

            const employeeIdentity =
                identityBanner.querySelector("#employee-identity");

            // Populate the banner using the current employee state.
            welcomeMessage.textContent =
                `Welcome, ${formatFieldName(employee.firstName)}!`;

            employeeIdentity.textContent =
                `${formatFieldName(employee.firstName)} ${formatFieldName(employee.lastName)} · Employee ID ${employee.employeeId}`;

            // Display the identity banner.
            identityBanner.hidden = false;
        }
    }


    // ==================================================
    // LANDING PAGE NAVIGATION
    // ==================================================

    if (section === "default-landing") {

        headerTitle.textContent =
            "All Things HR";

        // Create workspace navigation links.
        const workspaceLinks =
            availableWorkspaces
                .filter(workspace => workspaceNavigation[workspace])
                .map(workspace => {

                    const option =
                        workspaceNavigation[workspace];

                    const button =
                        document.createElement("button");

                    button.type = "button";
                    button.classList.add("menu-link");

                    button.dataset.page =
                        option.page;

                    button.textContent =
                        option.label;

                    return button;
                });

        // Add workspace heading.
        const workspaceHeading =
            document.createElement("div");

        workspaceHeading.classList.add("menu-heading");
        workspaceHeading.textContent =
            "Available Workspaces";

        // Create menu divider.
        const divider =
            document.createElement("div");

        divider.classList.add("menu-divider");

        // Create Sign Out button.
        const signOutButton =
            document.createElement("button");

        signOutButton.type = "button";
        signOutButton.classList.add(
            "menu-link",
            "sign-out-link"
        );

        signOutButton.dataset.action =
            "sign-out";

        signOutButton.textContent =
            "Sign Out";

        hamburgerMenu.replaceChildren(
            workspaceHeading,
            ...workspaceLinks,
            divider,
            signOutButton
        );

        return;
    }

    // ==================================================
    // WORKSPACE NAVIGATION
    // ==================================================

    const config = navigation[section];

    if (!config) {
        console.error(
            `Navigation configuration not found: ${section}`
        );
        return;
    }

    // Update application header.
    headerTitle.textContent = config.title;

    // Create workspace page links.
    const pageLinks = config.links.map(link => {

        const button = document.createElement("button");

        button.type = "button";
        button.classList.add("menu-link");

        button.dataset.page = link.page;
        button.textContent = link.label;

        return button;
    });

    // Create workspace heading.
    const workspaceHeading = document.createElement("div");

    workspaceHeading.classList.add("menu-heading");
    workspaceHeading.textContent = "Available Workspaces";

    // Create links to other authorized workspaces.
    const workspaceLinks = availableWorkspaces
        .filter(workspace => workspace !== section)
        .filter(workspace => workspaceNavigation[workspace])
        .map(workspace => {

            const option = workspaceNavigation[workspace];

            const button = document.createElement("button");

            button.type = "button";
            button.classList.add("menu-link");

            button.dataset.page = option.page;
            button.textContent = option.label;

            return button;
        });

    // Create dividers.
    const pageDivider = document.createElement("div");
    pageDivider.classList.add("menu-divider");

    const signOutDivider = document.createElement("div");
    signOutDivider.classList.add("menu-divider");

    // Create Sign Out button.
    const signOutButton = document.createElement("button");

    signOutButton.type = "button";
    signOutButton.classList.add("menu-link", "sign-out-link");
    signOutButton.dataset.action = "sign-out";
    signOutButton.textContent = "Sign Out";

    // Page heading 
    const pageHeading = document.createElement("div"); 
    pageHeading.classList.add("menu-heading"); 
    pageHeading.textContent = "Workspace Pages"; 


    // Display all navigation options.
    hamburgerMenu.replaceChildren(
        pageHeading, 
        ...pageLinks,
        pageDivider,
        workspaceHeading,
        ...workspaceLinks,
        signOutDivider,
        signOutButton
    );
}