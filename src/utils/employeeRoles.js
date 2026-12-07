export const isHrEmployee = (user) => {
  if (user?.role !== "employee") return false;
  const employeeId = String(user?.user_id || user?.userId || "");
  if (employeeId === "EMP-BLS-0001") return true;
  const jobDetails = `${user?.designation || ""} ${user?.department || ""}`;
  return /\bhr\b|human\s+resources/i.test(jobDetails);
};

export const isTejashHrEmployee = (user) =>
  user?.role === "employee" && String(user?.user_id || user?.userId || "") === "EMP-BLS-0001";
