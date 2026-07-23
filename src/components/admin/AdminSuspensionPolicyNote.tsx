import { Icon } from '@iconify/react'
import {
  ADMIN_NO_SHOW_AUTO_SUSPEND_NOTE,
  ADMIN_NO_SHOW_DISMISSED_NOTE,
  ADMIN_OFFENSE_HISTORY_NOTES,
  ADMIN_PERMANENT_BAN_NOTES,
  ADMIN_SUSPENSION_ESCALATION_ROWS,
  ADMIN_TEMPORARY_SUSPENSION_TRIGGERS,
  SUSPENSION_BAN_REFUND_EFFECT_PARAGRAPHS,
  SUSPENSION_BAN_REFUND_EFFECT_TITLE,
} from '@/constants/adminInternalRules'

interface AdminSuspensionPolicyNoteProps {
  /** When false, show the full reference inline (e.g. Admin Settings). */
  collapsible?: boolean
}

function AdminInternalRulesBody() {
  return (
    <div className="admin-internal-rules-body">
      <h3 className="admin-internal-rules-heading">Suspension &amp; Ban Policy</h3>

      <section className="admin-internal-rules-section">
        <h4 className="admin-internal-rules-subheading">Temporary Suspension</h4>
        <p className="admin-internal-rules-lead">Takes effect immediately when:</p>
        <ul className="admin-internal-rules-list">
          {ADMIN_TEMPORARY_SUSPENSION_TRIGGERS.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </section>

      <section className="admin-internal-rules-section">
        <h4 className="admin-internal-rules-subheading">Suspension Escalation</h4>
        <div className="admin-internal-rules-table-wrap">
          <table className="admin-internal-rules-table">
            <thead>
              <tr>
                <th scope="col">Offense</th>
                <th scope="col">Action</th>
              </tr>
            </thead>
            <tbody>
              {ADMIN_SUSPENSION_ESCALATION_ROWS.map((row) => (
                <tr key={row.offense}>
                  <td>{row.offense}</td>
                  <td>{row.action}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="admin-internal-rules-section">
        <h4 className="admin-internal-rules-subheading">No-Show Reports</h4>
        <p>{ADMIN_NO_SHOW_AUTO_SUSPEND_NOTE}</p>
        <p>{ADMIN_NO_SHOW_DISMISSED_NOTE}</p>
      </section>

      <section className="admin-internal-rules-section">
        <h4 className="admin-internal-rules-subheading">Permanent Ban</h4>
        <ul className="admin-internal-rules-list admin-internal-rules-list--plain">
          {ADMIN_PERMANENT_BAN_NOTES.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </section>

      <section className="admin-internal-rules-section">
        <h4 className="admin-internal-rules-subheading">Offense History</h4>
        <ul className="admin-internal-rules-list admin-internal-rules-list--plain">
          {ADMIN_OFFENSE_HISTORY_NOTES.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </section>
      <section className="admin-internal-rules-section">
        <h4 className="admin-internal-rules-subheading">{SUSPENSION_BAN_REFUND_EFFECT_TITLE}</h4>
        {SUSPENSION_BAN_REFUND_EFFECT_PARAGRAPHS.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </section>
    </div>
  )
}

export function AdminSuspensionPolicyNote({ collapsible = true }: AdminSuspensionPolicyNoteProps) {
  if (!collapsible) {
    return (
      <div className="admin-suspension-policy-note admin-suspension-policy-note--expanded">
        <AdminInternalRulesBody />
      </div>
    )
  }

  return (
    <details className="admin-suspension-policy-note">
      <summary>
        <Icon icon="ph:info" width={16} />
        Suspension &amp; ban policy (admin)
      </summary>
      <AdminInternalRulesBody />
    </details>
  )
}
