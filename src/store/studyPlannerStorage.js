export const STUDY_PLANS_STORAGE_KEY = 'itk-study-plans-v1';
export const STUDY_PLANS_EXPIRED_EVENT = 'itk:study-plans-expired';

export function loadStudyPlans() {
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(STUDY_PLANS_STORAGE_KEY) || '[]');
  } catch (error) {
    console.error('Could not read saved Study Planner plans.', error);
    return [];
  }

  if (!Array.isArray(saved)) return [];

  const plans = saved.filter((plan) => plan && typeof plan.id === 'string' && Array.isArray(plan.tasks));
  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const currentPlans = plans.filter((plan) => (
    typeof plan.endDate !== 'string'
    || !/^\d{4}-\d{2}-\d{2}$/.test(plan.endDate)
    || plan.endDate >= todayKey
  ));

  if (currentPlans.length !== plans.length) {
    try {
      localStorage.setItem(STUDY_PLANS_STORAGE_KEY, JSON.stringify(currentPlans));
      window.dispatchEvent(new Event(STUDY_PLANS_EXPIRED_EVENT));
    } catch (error) {
      console.error('Could not remove expired Study Planner plans from storage.', error);
    }
  }

  return currentPlans;
}
