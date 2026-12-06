export function PreviewNotice({
  show,
  message,
}: {
  show: boolean;
  message?: string;
}) {
  if (!show) return null;
  return (
    <div className="preview-notice" role="alert">
      {message ||
        "Unable to load live data from the API. Check that you are signed in and the backend is running."}
    </div>
  );
}
