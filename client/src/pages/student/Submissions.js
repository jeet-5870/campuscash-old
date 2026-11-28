import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Async, Badge, Button, Check, EmptyState, Field, FormError, Notice, PageHeader, Stub } from '../../components/ui';
import { useApi, useForm } from '../../hooks';
import { api } from '../../services/api';
import { applicationState, formatDate, isPast, link } from '../../utils';

function SubmitForm({ application, onSubmitted }) {
  const form = useForm(
    { content_url: application.content_url || '', disclosure_confirmed: false },
    {
      content_url: link(['https:']),
      disclosure_confirmed: (value) => (value ? undefined : `Confirm that your content shows ${application.disclosure_tag}`),
    },
    async (values) => {
      await api.post(`/campaigns/applications/${application.id}/submit`, values);
      onSubmitted(`Content for ${application.campaign_title} sent for review.`);
    },
  );
  return (
    <form onSubmit={form.submit} noValidate>
      <Field label="Public link to your content" type="url" placeholder="https://" {...form.bind('content_url')} />
      <Check
        label={`My content clearly shows ${application.disclosure_tag} as a paid collaboration.`}
        {...form.bindCheck('disclosure_confirmed')}
      />
      <FormError error={form.error} />
      <Button type="submit" pending={form.pending}>Submit for review</Button>
    </form>
  );
}

function Submission({ application, onSubmitted }) {
  const { status, content_url: url, deadline } = application;
  return (
    <article className="card">
      <div className="card-header">
        <div>
          <h3>{application.campaign_title}</h3>
          <p className="muted">{application.company_name}</p>
        </div>
        <Badge value={applicationState(application)} />
      </div>
      <p><strong>Deliverables:</strong> {application.deliverables}</p>
      <Stub amount={application.payout} caption={status === 'Approved' ? 'added to your wallet' : 'on approval'} />
      {status === 'Selected' && (isPast(deadline) ? (
        <p className="alert">The deadline was {formatDate(deadline)}. Submissions are closed.</p>
      ) : (
        <>
          {url && <p className="disclosure">The brand asked for changes. Update your content, then submit it again.</p>}
          <p>Submit by <strong>{formatDate(deadline)}</strong></p>
          <SubmitForm application={application} onSubmitted={onSubmitted} />
        </>
      ))}
      {status !== 'Selected' && url?.startsWith('https://') && (
        <p>
          <a href={url} target="_blank" rel="noopener noreferrer">View submitted content</a>
          <span className="muted"> sent {formatDate(application.submitted_at)}</span>
        </p>
      )}
    </article>
  );
}

const SECTIONS = [['Selected', 'To submit'], ['Submitted', 'In review'], ['Approved', 'Paid']];

export default function Submissions() {
  const resource = useApi('/campaigns/applications');
  const [notice, setNotice] = useState('');
  const onSubmitted = (message) => { setNotice(message); resource.reload(); };

  return (
    <>
      <PageHeader title="Creator submissions" description="Send content for the campaigns you were selected for." />
      <Notice message={notice} />
      <Async resources={[resource]}>
        {({ applications }) => {
          const groups = SECTIONS
            .map(([status, title]) => [title, applications.filter((a) => a.status === status)])
            .filter(([, items]) => items.length);
          if (!groups.length) {
            return (
              <EmptyState title="Nothing to submit yet">
                <p>Campaigns appear here after a brand selects you.</p>
                <Link className="btn btn-primary" to="/student?tab=campaigns">Browse campaigns</Link>
              </EmptyState>
            );
          }
          return (
            <div className="stack">
              {groups.map(([title, items]) => (
                <section key={title} className="stack">
                  <h2>{title}</h2>
                  <div className="grid">
                    {items.map((a) => <Submission key={a.id} application={a} onSubmitted={onSubmitted} />)}
                  </div>
                </section>
              ))}
            </div>
          );
        }}
      </Async>
    </>
  );
}
