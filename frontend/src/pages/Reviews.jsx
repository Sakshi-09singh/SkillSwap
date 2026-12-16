import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import PageHeader from "../components/common/PageHeader";
import UserAvatar from "../components/common/UserAvatar";
import api from "../services/api";

function Reviews() {
  const [reviews, setReviews] = useState([]);
  const [averageRating, setAverageRating] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/reviews/received")
      .then(({ data }) => {
        setReviews(data.reviews);
        setAverageRating(data.averageRating);
      })
      .catch((requestError) => setError(requestError.response?.data?.message || "Could not load reviews."));
  }, []);

  return (
    <>
      <PageHeader
        eyebrow="Community feedback"
        title="Reviews"
        description="Reviews are shared after completed learning sessions."
        action={(
          <div className="flex items-center gap-2 rounded-xl bg-amber-50 px-4 py-3 text-amber-700">
            <Star size={18} fill="currentColor" />
            <strong>{averageRating ? averageRating.toFixed(1) : "—"}</strong>
            <span className="text-sm">({reviews.length})</span>
          </div>
        )}
      />
      {error && <p role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {reviews.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <Star className="mx-auto text-amber-500" />
          <h2 className="mt-3 font-semibold">No reviews yet</h2>
          <p className="mt-2 text-sm text-slate-500">Complete a session and invite your learning partner to leave feedback.</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {reviews.map((review) => (
            <article key={review._id} className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center gap-3">
                <UserAvatar user={review.author} />
                <div className="min-w-0 flex-1"><h2 className="font-semibold">{review.author.name}</h2><p className="text-xs text-slate-500">{review.session?.title || "Learning session"}</p></div>
                <div className="flex items-center gap-1 text-sm font-bold text-amber-600"><Star size={15} fill="currentColor" />{review.rating}</div>
              </div>
              <p className="mt-4 leading-6 text-slate-700">{review.comment || "No written comment."}</p>
              <time className="mt-3 block text-xs text-slate-400">{new Date(review.createdAt).toLocaleDateString()}</time>
            </article>
          ))}
        </div>
      )}
    </>
  );
}

export default Reviews;
