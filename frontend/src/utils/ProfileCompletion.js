export const getProfileCompletion = (profile) => {
  if (!profile) return 0;

  const fields = [
    "full_name",
    "phone",
    "education",
    "experience",
    "skills",
    "resume",
  ];

  const filledFields = fields.filter(
    (field) => profile[field] && profile[field].toString().trim() !== ""
  );

  return Math.round((filledFields.length / fields.length) * 100);
};
