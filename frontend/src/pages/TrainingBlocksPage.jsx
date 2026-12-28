import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  createTrainingBlock,
  deleteTrainingBlock,
  getTrainingBlock,
  listTrainingBlocks,
  updateTrainingBlock,
} from "../services/api";
import { useTrainingBlocksStore } from "../trainingBlocksStore";

const emptyForm = { name: "", start_date: "", end_date: "" };

function getErrorMessage(error) {
  return error instanceof Error ? error.message : "Something went wrong.";
}

function displayDate(value) {
  return value || "Not set";
}

export default function TrainingBlocksPage() {
  const blocks = useTrainingBlocksStore((state) => state.blocks);
  const loading = useTrainingBlocksStore((state) => state.loading);
  const error = useTrainingBlocksStore((state) => state.error);
  const setLoading = useTrainingBlocksStore((state) => state.setLoading);
  const setBlocks = useTrainingBlocksStore((state) => state.setBlocks);
  const setError = useTrainingBlocksStore((state) => state.setError);
  const upsertBlock = useTrainingBlocksStore((state) => state.upsertBlock);
  const removeBlock = useTrainingBlocksStore((state) => state.removeBlock);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [viewingId, setViewingId] = useState(null);
  const [actionError, setActionError] = useState("");
  const [saving, setSaving] = useState(false);

  const loadBlocks = useCallback(async () => {
    setLoading();
    try {
      setBlocks(await listTrainingBlocks());
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }, [setBlocks, setError, setLoading]);

  useEffect(() => {
    let active = true;
    setLoading();
    listTrainingBlocks()
      .then((result) => {
        if (active) setBlocks(result);
      })
      .catch((requestError) => {
        if (active) setError(getErrorMessage(requestError));
      });
    return () => {
      active = false;
    };
  }, [setBlocks, setError, setLoading]);

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
    setActionError("");
  }

  function editBlock(block) {
    setForm({
      name: block.name,
      start_date: block.start_date || "",
      end_date: block.end_date || "",
    });
    setEditingId(block.id);
    setViewingId(null);
    setActionError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setActionError("");
    setSaving(true);
    const payload = {
      name: form.name.trim(),
      start_date: form.start_date || null,
      end_date: form.end_date || null,
    };

    try {
      const block =
        editingId === null
          ? await createTrainingBlock(payload)
          : await updateTrainingBlock(editingId, payload);
      upsertBlock(block);
      setViewingId(block.id);
      resetForm();
    } catch (requestError) {
      setActionError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(block) {
    setActionError("");
    try {
      await deleteTrainingBlock(block.id);
      removeBlock(block.id);
      if (viewingId === block.id) setViewingId(null);
      if (editingId === block.id) resetForm();
    } catch (requestError) {
      setActionError(getErrorMessage(requestError));
    }
  }

  async function handleView(block) {
    setActionError("");
    try {
      const result = await getTrainingBlock(block.id);
      upsertBlock(result);
      setViewingId(result.id);
    } catch (requestError) {
      setActionError(getErrorMessage(requestError));
    }
  }

  const viewedBlock = blocks.find((block) => block.id === viewingId);

  return (
    <main className="training-blocks-page">
      <header className="training-blocks-header">
        <div>
          <h1>Training blocks</h1>
          <p>Organize your training into focused blocks.</p>
        </div>
        <Link to="/app">Back to home</Link>
      </header>

      {error && (
        <section className="training-block-panel" aria-label="Loading error">
          <p role="alert">{error}</p>
          <button onClick={loadBlocks} type="button">
            Retry
          </button>
        </section>
      )}

      {viewedBlock && (
        <section className="training-block-panel" aria-labelledby="block-detail">
          <h2 id="block-detail">{viewedBlock.name}</h2>
          <p>Start date: {displayDate(viewedBlock.start_date)}</p>
          <p>End date: {displayDate(viewedBlock.end_date)}</p>
          <button onClick={() => setViewingId(null)} type="button">
            Close details
          </button>
        </section>
      )}

      <section className="training-block-panel" aria-labelledby="block-list">
        <h2 id="block-list">Your blocks</h2>
        {loading ? (
          <p role="status">Loading training blocks...</p>
        ) : blocks.length === 0 ? (
          <p>No training blocks yet. Create one to get started.</p>
        ) : (
          <ul className="training-block-list">
            {blocks.map((block) => (
              <li className="training-block-card" key={block.id}>
                <div>
                  <h3>{block.name}</h3>
                  <p>
                    {displayDate(block.start_date)} to{" "}
                    {displayDate(block.end_date)}
                  </p>
                </div>
                <div className="training-block-actions">
                  <Link
                    to={`/app/training-blocks/${block.id}/workouts`}
                  >
                    Workouts
                  </Link>
                  <button
                    onClick={() => handleView(block)}
                    type="button"
                  >
                    View
                  </button>
                  <button
                    aria-label={`Edit ${block.name}`}
                    onClick={() => editBlock(block)}
                    type="button"
                  >
                    Edit
                  </button>
                  <button
                    aria-label={`Delete ${block.name}`}
                    className="danger-button"
                    onClick={() => handleDelete(block)}
                    type="button"
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="training-block-panel" aria-labelledby="block-form">
        <h2 id="block-form">
          {editingId === null ? "Create a training block" : "Edit training block"}
        </h2>
        <form className="training-block-form" onSubmit={handleSubmit}>
          <label>
            Name
            <input
              autoComplete="off"
              maxLength={200}
              onChange={(event) =>
                setForm({ ...form, name: event.target.value })
              }
              required
              value={form.name}
            />
          </label>
          <label>
            Start date
            <input
              onChange={(event) =>
                setForm({ ...form, start_date: event.target.value })
              }
              type="date"
              value={form.start_date}
            />
          </label>
          <label>
            End date
            <input
              onChange={(event) =>
                setForm({ ...form, end_date: event.target.value })
              }
              type="date"
              value={form.end_date}
            />
          </label>
          {actionError && <p role="alert">{actionError}</p>}
          <div className="training-block-actions">
            <button disabled={saving} type="submit">
              {saving
                ? "Saving..."
                : editingId === null
                  ? "Create training block"
                  : "Save changes"}
            </button>
            {editingId !== null && (
              <button onClick={resetForm} type="button">
                Cancel edit
              </button>
            )}
          </div>
        </form>
      </section>
    </main>
  );
}
