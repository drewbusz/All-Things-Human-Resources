
const { pool } = require("../config/database");


function toHistoryValue(value) {

    if (value === null || value === undefined) {
        return "";
    }

    return String(value).slice(0, 255);
}


async function getRequestById(requestId) {

    const sql = `
        SELECT
            rv.*,
            requester.manager_id,
            CONCAT(manager.first_name, ' ', manager.last_name) AS manager_name
        FROM request_view rv
        INNER JOIN employee requester
            ON requester.employee_id = rv.employee_id
        LEFT JOIN employee manager
            ON manager.employee_id = requester.manager_id
        WHERE rv.request_id = ?
        LIMIT 1
    `;

    const [rows] = await pool.execute(
        sql,
        [requestId]
    );

    if (rows.length === 0) {
        return null;
    }

    const request = rows[0];

    // Existing request_auth records populate the manager's checkboxes.
    // Exclude the assigned processor, who always gets access automatically.
    request.authorized_employee_ids = [];
    if (request.confidentiality_level === "Highly Confidential") {
        const [authorized] = await pool.execute(`
            SELECT DISTINCT ra.employee_id
            FROM request_auth ra
            JOIN authorization a ON a.auth_id = ra.auth_id
                AND a.employee_id = ra.employee_id
            WHERE ra.request_id = ?
              AND ra.employee_id <> COALESCE(?, 0)
              AND a.auth_type_id IN (3, 6)
              AND a.is_active = TRUE
              AND a.effective_date <= CURRENT_TIMESTAMP
              AND (a.expiration_date IS NULL OR a.expiration_date >= CURRENT_DATE)
              AND ra.is_active = TRUE
              AND ra.effective_date <= CURRENT_TIMESTAMP
              AND (ra.expiration_date IS NULL OR ra.expiration_date >= CURRENT_TIMESTAMP)
        `, [requestId, request.assigned_emp_id]);
        request.authorized_employee_ids = authorized.map(row => Number(row.employee_id));
    }

    return request;
}


async function getWorkflowStepsByRequestType(
    requestTypeId,
    connection = pool
) {

    const sql = `
        SELECT
            workflow_step_id,
            request_type_id,
            step_name,
            step_num,
            step_code
        FROM workflow_step
        WHERE request_type_id = ?
          AND is_active = TRUE
        ORDER BY step_num ASC
    `;

    const [rows] = await connection.execute(
        sql,
        [requestTypeId]
    );

    return rows;
}


async function getRequestHistoryByRequestId(
    requestId
) {

    const sql = `
        SELECT
            rh.request_history_id,
            rh.request_id,
            rh.created_by_emp_id,
            CONCAT(
                e.first_name,
                ' ',
                e.last_name
            ) AS changed_by,
            rh.modified_field,
            CASE
                WHEN rh.modified_field = 'current_step_id'
                    THEN COALESCE(
                        previous_step.step_name,
                        rh.previous_value
                    )
                WHEN rh.modified_field = 'assigned_emp_id'
                    THEN COALESCE(
                        CONCAT(
                            previous_employee.first_name,
                            ' ',
                            previous_employee.last_name
                        ),
                        rh.previous_value
                    )
                ELSE rh.previous_value
            END AS previous_value,
            CASE
                WHEN rh.modified_field = 'current_step_id'
                    THEN COALESCE(
                        current_step.step_name,
                        rh.current_value
                    )
                WHEN rh.modified_field = 'assigned_emp_id'
                    THEN COALESCE(
                        CONCAT(
                            current_employee.first_name,
                            ' ',
                            current_employee.last_name
                        ),
                        rh.current_value
                    )
                ELSE rh.current_value
            END AS current_value,
            rh.date_modified,
            rh.type
        FROM request_history rh
        INNER JOIN employee e
            ON rh.created_by_emp_id = e.employee_id
        LEFT JOIN workflow_step previous_step
            ON rh.modified_field = 'current_step_id'
            AND CAST(previous_step.workflow_step_id AS CHAR) =
                rh.previous_value
        LEFT JOIN workflow_step current_step
            ON rh.modified_field = 'current_step_id'
            AND CAST(current_step.workflow_step_id AS CHAR) =
                rh.current_value
        LEFT JOIN employee previous_employee
            ON rh.modified_field = 'assigned_emp_id'
            AND CAST(previous_employee.employee_id AS CHAR) =
                rh.previous_value
        LEFT JOIN employee current_employee
            ON rh.modified_field = 'assigned_emp_id'
            AND CAST(current_employee.employee_id AS CHAR) =
                rh.current_value
        WHERE rh.request_id = ?
        ORDER BY
            rh.date_modified DESC,
            rh.request_history_id DESC
    `;

    const [rows] = await pool.execute(
        sql,
        [requestId]
    );

    return rows;
}


async function getAssignedRequestsByEmpId(
    employeeId
) {

    const sql = `
        SELECT *
        FROM request_view
        WHERE assigned_emp_id = ?
        ORDER BY submission_date DESC
    `;

    const [rows] = await pool.execute(
        sql,
        [employeeId]
    );

    return rows;
}


async function getUnassignedRequests() {

    const sql = `
        SELECT *
        FROM request_view
        WHERE assigned_emp_id IS NULL
        ORDER BY submission_date DESC
    `;

    const [rows] = await pool.execute(sql);

    return rows;
}


async function getRequestAuthorizations(
    requestId,
    employeeId,
    connection = pool
) {

    const sql = `
        SELECT
            ra.request_auth_id,
            a.auth_type_id,
            at.can_view,
            CASE WHEN a.auth_type_id = 5
                     OR r.assigned_emp_id = a.employee_id
                 THEN at.can_update ELSE FALSE END AS can_update,
            at.can_approve
        FROM authorization a
        INNER JOIN authorization_type at
            ON a.auth_type_id = at.auth_type_id
        INNER JOIN employee e
            ON a.employee_id = e.employee_id
        INNER JOIN request r ON r.request_id = ?
        LEFT JOIN request_auth ra
            ON ra.auth_id = a.auth_id
            AND ra.employee_id = a.employee_id
            AND ra.request_id = ?
            AND ra.is_active = TRUE
            AND ra.effective_date <= CURRENT_TIMESTAMP
            AND (
                ra.expiration_date IS NULL
                OR ra.expiration_date >= CURRENT_TIMESTAMP
            )
        WHERE a.employee_id = ?
          AND (
              a.auth_type_id = 5
              OR ra.request_auth_id IS NOT NULL
          )
          AND e.status = 'active'
          AND a.is_active = TRUE
          AND a.effective_date <= CURRENT_TIMESTAMP
          AND (
              a.expiration_date IS NULL
              OR a.expiration_date >= CURRENT_DATE
          )
          AND at.is_active = TRUE
    `;

    const [rows] = await connection.execute(
        sql,
        [requestId, requestId, employeeId]
    );

    return rows;
}


async function updateRequest(
    requestId,
    actingEmployeeId,
    requestData,
    validateUpdate
) {

    if (typeof validateUpdate !== "function") {
        throw new Error(
            "Request update validation is required."
        );
    }

    const connection =
        await pool.getConnection();

    try {

        await connection.beginTransaction();

        const [rows] =
            await connection.execute(
                `
                SELECT
                    request_id,
                    request_type_id,
                    employee_id,
                    assigned_emp_id,
                    current_step_id,
                    priority_level,
                    DATE_FORMAT(
                        expected_completion,
                        '%Y-%m-%d'
                    ) AS expected_completion,
                    brief_summary,
                    confidentiality_level
                FROM request
                WHERE request_id = ?
                FOR UPDATE
                `,
                [requestId]
            );

        if (rows.length === 0) {

            await connection.rollback();

            return false;
        }

        const currentRequest = rows[0];

        // Validate using the current, locked request.
        const validatedData = await validateUpdate(
            currentRequest,
            requestData,
            connection
        );

        if (
            !validatedData ||
            typeof validatedData !== "object" ||
            Array.isArray(validatedData)
        ) {
            throw new Error(
                "Request validation must return update data."
            );
        }

        const trackedFields = [
            "assigned_emp_id",
            "current_step_id",
            "priority_level",
            "expected_completion",
            "brief_summary",
            "confidentiality_level"
        ];

        const updatedRequest = {
            ...currentRequest
        };

        for (const field of trackedFields) {

            if (
                Object.prototype.hasOwnProperty.call(
                    validatedData,
                    field
                )
            ) {
                updatedRequest[field] =
                    validatedData[field];
            }
        }

        const changes = [];

        for (const field of trackedFields) {

            const oldValue =
                currentRequest[field];

            const newValue =
                updatedRequest[field];

            if (
                String(oldValue ?? "") !==
                String(newValue ?? "")
            ) {
                changes.push({
                    field,
                    oldValue,
                    newValue
                });
            }
        }

        if (changes.length === 0) {

            await connection.commit();

            return true;
        }

        await connection.execute(
            `
            UPDATE request
            SET
                assigned_emp_id = ?,
                current_step_id = ?,
                priority_level = ?,
                expected_completion = ?,
                brief_summary = ?,
                confidentiality_level = ?
            WHERE request_id = ?
            `,
            [
                updatedRequest.assigned_emp_id,
                updatedRequest.current_step_id,
                updatedRequest.priority_level,
                updatedRequest.expected_completion,
                updatedRequest.brief_summary,
                updatedRequest.confidentiality_level,
                requestId
            ]
        );

        const historySql = `
            INSERT INTO request_history (
                request_id,
                created_by_emp_id,
                modified_field,
                previous_value,
                current_value,
                type
            )
            VALUES (?, ?, ?, ?, ?, ?)
        `;

        for (const change of changes) {

            await connection.execute(
                historySql,
                [
                    requestId,
                    actingEmployeeId,
                    change.field,
                    toHistoryValue(
                        change.oldValue
                    ),
                    toHistoryValue(
                        change.newValue
                    ),
                    "updated"
                ]
            );
        }

        await connection.commit();

        return true;

    } catch (error) {

        await connection.rollback();

        throw error;

    } finally {

        connection.release();
    }
}


module.exports = {
    getRequestById,
    getWorkflowStepsByRequestType,
    getRequestHistoryByRequestId,
    getAssignedRequestsByEmpId,
    getUnassignedRequests,
    getRequestAuthorizations,
    updateRequest
};
