import RequestDetailView from './RequestDetailView';

export default function RequestDetailViewWrapper() {
  const token = localStorage.getItem('la_token');

  return <RequestDetailView token={token} />;
}
