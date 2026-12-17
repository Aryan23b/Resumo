function splitLines(text) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function splitCommaList(text) {
  return text
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export default function ResumeEditor({
  resume,
  templates,
  templateId,
  onChangeResume,
  onChangeTemplate,
  onSaveAndPreview,
  isSaving,
  statusMessage,
}) {
  function updateField(field, value) {
    onChangeResume({ ...resume, [field]: value });
  }

  function updateLink(field, value) {
    onChangeResume({
      ...resume,
      links: { ...resume.links, [field]: value },
    });
  }

  function updateListEntry(section, index, patch) {
    const next = resume[section].map((entry, idx) =>
      idx === index ? { ...entry, ...patch } : entry,
    );
    onChangeResume({ ...resume, [section]: next });
  }

  function addEntry(section, template) {
    onChangeResume({
      ...resume,
      [section]: [...resume[section], template],
    });
  }

  function removeEntry(section, index) {
    onChangeResume({
      ...resume,
      [section]: resume[section].filter((_, idx) => idx !== index),
    });
  }

  function handleSubmit(event) {
    event.preventDefault();
    onSaveAndPreview();
  }

  return (
    <section className="editor-view" aria-labelledby="editor-title">
      <div className="preview-toolbar">
        <div>
          <p className="eyebrow">Customize details</p>
          <h1 id="editor-title">Edit Portfolio</h1>
          <p className="parse-message">
            Adjust any extracted section or choose a different portfolio
            template, then save to update your live preview.
          </p>
        </div>
      </div>

      <form className="editor-form" onSubmit={handleSubmit}>
        <fieldset className="editor-card">
          <legend>Template</legend>
          <div className="template-grid">
            {templates.map((template) => (
              <button
                key={template.id}
                type="button"
                className={
                  templateId === template.id
                    ? "template-option is-selected"
                    : "template-option"
                }
                onClick={() => onChangeTemplate(template.id)}
              >
                <strong>{template.name}</strong>
                <span>{template.description}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="editor-card">
          <legend>Profile &amp; Contact</legend>
          <div className="field-grid">
            <label className="field">
              <span>Full Name</span>
              <input
                type="text"
                value={resume.name}
                onChange={(e) => updateField("name", e.target.value)}
              />
            </label>
            <label className="field">
              <span>Headline</span>
              <input
                type="text"
                value={resume.headline}
                onChange={(e) => updateField("headline", e.target.value)}
              />
            </label>
            <label className="field field-full">
              <span>About Me</span>
              <textarea
                rows={3}
                value={resume.about}
                onChange={(e) => updateField("about", e.target.value)}
              />
            </label>
            <label className="field">
              <span>Email</span>
              <input
                type="text"
                value={resume.email}
                onChange={(e) => updateField("email", e.target.value)}
              />
            </label>
            <label className="field">
              <span>Phone</span>
              <input
                type="text"
                value={resume.phone}
                onChange={(e) => updateField("phone", e.target.value)}
              />
            </label>
            <label className="field">
              <span>Location</span>
              <input
                type="text"
                value={resume.location}
                onChange={(e) => updateField("location", e.target.value)}
              />
            </label>
            <label className="field">
              <span>LinkedIn URL</span>
              <input
                type="text"
                value={resume.links.linkedin}
                onChange={(e) => updateLink("linkedin", e.target.value)}
              />
            </label>
            <label className="field">
              <span>GitHub URL</span>
              <input
                type="text"
                value={resume.links.github}
                onChange={(e) => updateLink("github", e.target.value)}
              />
            </label>
            <label className="field">
              <span>Website URL</span>
              <input
                type="text"
                value={resume.links.website}
                onChange={(e) => updateLink("website", e.target.value)}
              />
            </label>
            <label className="field field-full">
              <span>Other Links (one URL per line)</span>
              <textarea
                rows={2}
                value={resume.links.other.join("\n")}
                onChange={(e) => updateLink("other", splitLines(e.target.value))}
              />
            </label>
          </div>
        </fieldset>

        <fieldset className="editor-card">
          <legend>Skills</legend>
          <div className="field-grid">
            <label className="field field-full">
              <span>Technical Skills (comma-separated)</span>
              <input
                type="text"
                value={resume.skills.technical.join(", ")}
                onChange={(e) =>
                  onChangeResume({
                    ...resume,
                    skills: {
                      ...resume.skills,
                      technical: splitCommaList(e.target.value),
                    },
                  })
                }
              />
            </label>
            <label className="field field-full">
              <span>Other / Soft Skills (comma-separated)</span>
              <input
                type="text"
                value={resume.skills.other.join(", ")}
                onChange={(e) =>
                  onChangeResume({
                    ...resume,
                    skills: {
                      ...resume.skills,
                      other: splitCommaList(e.target.value),
                    },
                  })
                }
              />
            </label>
          </div>
        </fieldset>

        <fieldset className="editor-card">
          <div className="fieldset-header">
            <legend>Experience</legend>
            <button
              type="button"
              className="chip-button"
              onClick={() =>
                addEntry("experience", {
                  company: "",
                  role: "",
                  duration: "",
                  points: [],
                })
              }
            >
              + Add experience
            </button>
          </div>
          {resume.experience.map((entry, index) => (
            <div key={index} className="repeater-item">
              <div className="field-grid">
                <label className="field">
                  <span>Role</span>
                  <input
                    type="text"
                    value={entry.role}
                    onChange={(e) =>
                      updateListEntry("experience", index, {
                        role: e.target.value,
                      })
                    }
                  />
                </label>
                <label className="field">
                  <span>Company</span>
                  <input
                    type="text"
                    value={entry.company}
                    onChange={(e) =>
                      updateListEntry("experience", index, {
                        company: e.target.value,
                      })
                    }
                  />
                </label>
                <label className="field field-full">
                  <span>Duration</span>
                  <input
                    type="text"
                    value={entry.duration}
                    onChange={(e) =>
                      updateListEntry("experience", index, {
                        duration: e.target.value,
                      })
                    }
                  />
                </label>
                <label className="field field-full">
                  <span>Highlights (one bullet per line)</span>
                  <textarea
                    rows={3}
                    value={entry.points.join("\n")}
                    onChange={(e) =>
                      updateListEntry("experience", index, {
                        points: splitLines(e.target.value),
                      })
                    }
                  />
                </label>
              </div>
              <button
                type="button"
                className="text-button danger-text"
                onClick={() => removeEntry("experience", index)}
              >
                Remove entry
              </button>
            </div>
          ))}
        </fieldset>

        <fieldset className="editor-card">
          <div className="fieldset-header">
            <legend>Education</legend>
            <button
              type="button"
              className="chip-button"
              onClick={() =>
                addEntry("education", {
                  institution: "",
                  degree: "",
                  years: "",
                  grade: "",
                })
              }
            >
              + Add education
            </button>
          </div>
          {resume.education.map((entry, index) => (
            <div key={index} className="repeater-item">
              <div className="field-grid">
                <label className="field">
                  <span>Institution</span>
                  <input
                    type="text"
                    value={entry.institution}
                    onChange={(e) =>
                      updateListEntry("education", index, {
                        institution: e.target.value,
                      })
                    }
                  />
                </label>
                <label className="field">
                  <span>Degree</span>
                  <input
                    type="text"
                    value={entry.degree}
                    onChange={(e) =>
                      updateListEntry("education", index, {
                        degree: e.target.value,
                      })
                    }
                  />
                </label>
                <label className="field">
                  <span>Years</span>
                  <input
                    type="text"
                    value={entry.years}
                    onChange={(e) =>
                      updateListEntry("education", index, {
                        years: e.target.value,
                      })
                    }
                  />
                </label>
                <label className="field">
                  <span>Grade / GPA</span>
                  <input
                    type="text"
                    value={entry.grade}
                    onChange={(e) =>
                      updateListEntry("education", index, {
                        grade: e.target.value,
                      })
                    }
                  />
                </label>
              </div>
              <button
                type="button"
                className="text-button danger-text"
                onClick={() => removeEntry("education", index)}
              >
                Remove entry
              </button>
            </div>
          ))}
        </fieldset>

        <fieldset className="editor-card">
          <div className="fieldset-header">
            <legend>Projects</legend>
            <button
              type="button"
              className="chip-button"
              onClick={() =>
                addEntry("projects", {
                  title: "",
                  description: "",
                  tech: [],
                  link: "",
                })
              }
            >
              + Add project
            </button>
          </div>
          {resume.projects.map((entry, index) => (
            <div key={index} className="repeater-item">
              <div className="field-grid">
                <label className="field">
                  <span>Title</span>
                  <input
                    type="text"
                    value={entry.title}
                    onChange={(e) =>
                      updateListEntry("projects", index, {
                        title: e.target.value,
                      })
                    }
                  />
                </label>
                <label className="field">
                  <span>Link</span>
                  <input
                    type="text"
                    value={entry.link}
                    onChange={(e) =>
                      updateListEntry("projects", index, {
                        link: e.target.value,
                      })
                    }
                  />
                </label>
                <label className="field field-full">
                  <span>Description</span>
                  <textarea
                    rows={2}
                    value={entry.description}
                    onChange={(e) =>
                      updateListEntry("projects", index, {
                        description: e.target.value,
                      })
                    }
                  />
                </label>
                <label className="field field-full">
                  <span>Tech Stack (comma-separated)</span>
                  <input
                    type="text"
                    value={entry.tech.join(", ")}
                    onChange={(e) =>
                      updateListEntry("projects", index, {
                        tech: splitCommaList(e.target.value),
                      })
                    }
                  />
                </label>
              </div>
              <button
                type="button"
                className="text-button danger-text"
                onClick={() => removeEntry("projects", index)}
              >
                Remove project
              </button>
            </div>
          ))}
        </fieldset>

        <fieldset className="editor-card">
          <legend>Certifications &amp; Achievements</legend>
          <div className="field-grid">
            <label className="field">
              <span>Certifications (one per line)</span>
              <textarea
                rows={3}
                value={resume.certifications.join("\n")}
                onChange={(e) =>
                  updateField("certifications", splitLines(e.target.value))
                }
              />
            </label>
            <label className="field">
              <span>Achievements (one per line)</span>
              <textarea
                rows={3}
                value={resume.achievements.join("\n")}
                onChange={(e) =>
                  updateField("achievements", splitLines(e.target.value))
                }
              />
            </label>
          </div>
        </fieldset>

        <div className="editor-footer">
          <p className="upload-status" role="status" aria-live="polite">
            {statusMessage}
          </p>
          <button
            type="submit"
            className="primary-button"
            disabled={isSaving}
          >
            {isSaving ? "Saving..." : "Save & Preview"}
          </button>
        </div>
      </form>
    </section>
  );
}
