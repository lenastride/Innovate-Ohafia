<script setup lang="ts">
const isOpen = ref(false);
const isSubmitting = ref(false);
const errorMessage = ref('');
const emailNotice = ref('');
const joined = ref(false);
const form = reactive({
  firstName: '',
  lastName: '',
  email: '',
  phoneNumber: '',
  interest: '',
  availability: '',
});

const interests = [
  'General support',
  'Mentoring and teaching',
  'Event support',
  'Technical and design',
  'Media and content',
  'Other',
];

const sanitizePhoneNumber = (event: Event) => {
  const input = event.target as HTMLInputElement;
  const phoneNumber = input.value.replace(/[^\d+\s()-]/g, '');

  input.value = phoneNumber;
  form.phoneNumber = phoneNumber.trim();
};

const open = () => {
  isOpen.value = true;
  joined.value = false;
  errorMessage.value = '';
  emailNotice.value = '';
};

const close = () => {
  if (!isSubmitting.value) isOpen.value = false;
};

const submit = async () => {
  errorMessage.value = '';
  emailNotice.value = '';
  isSubmitting.value = true;

  try {
    const result = await $fetch('/api/volunteers/join', {
      method: 'POST',
      body: form,
    });

    joined.value = true;
    if (result?.emailNotice) {
      emailNotice.value = result.emailNotice;
    }
  } catch (error: any) {
    errorMessage.value = error?.data?.statusMessage || 'We are still setting up things. Please try again later.';
  } finally {
    isSubmitting.value = false;
  }
};
</script>

<template>
  <section class="mt-5 flex flex-col items-center justify-center gap-4 bg-[url(/hero-background.png)] px-2 py-[2em] text-white">
    <h2 class="text-center text-2xl font-bold">Volunteer with Innovate Ohafia</h2>
    <p class="max-w-2xl text-center text-white/90">
      Every indigene of Ohafia is already a member of this initiative. Stand up to become a volunteer and help us deliver the cohorts, meetups and conferences.
    </p>
    <button type="button" class="bg-[#D90000] px-4 py-2 font-bold" @click="open">Become a volunteer</button>
  </section>

  <Teleport to="body">
    <Transition name="volunteer-modal">
      <div v-if="isOpen" class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4" role="presentation">
        <section class="volunteer-modal__panel relative flex w-full max-w-lg max-h-[calc(100dvh-2rem)] flex-col overflow-hidden bg-white text-slate-900 shadow-2xl" role="dialog" aria-modal="true" aria-labelledby="volunteer-title">
          <button type="button" class="absolute right-3 top-2 z-10 text-3xl leading-none text-slate-500 hover:text-slate-900" aria-label="Close volunteer form" @click="close">&times;</button>

          <div class="overflow-y-auto overscroll-contain p-5 sm:p-7">
            <template v-if="joined">
              <h2 id="volunteer-title" class="pr-8 text-2xl font-bold">Thank you for volunteering!</h2>
              <p class="mt-3 leading-6">We have your details and will reach out with the next cohort, meetup or conference where you can help.</p>
              <p v-if="emailNotice" class="mt-4 rounded border-l-4 border-[#D90000] bg-red-50 px-4 py-3 text-sm text-red-800">{{ emailNotice }}</p>
              <button type="button" class="mt-6 bg-[#D90000] px-5 py-3 font-bold text-white" @click="close">Done</button>
            </template>

            <template v-else>
              <h2 id="volunteer-title" class="pr-8 text-2xl font-bold">Become a volunteer</h2>
              <p class="mt-1 text-sm leading-5 text-slate-600 sm:text-base">
                As an initiative serving Ohafia, every indigene is already a member. Volunteers help us run cohorts, meetups and conferences.
              </p>

              <form class="mt-4 space-y-3 sm:mt-5 sm:space-y-4" @submit.prevent="submit">
                <div class="grid gap-3 sm:grid-cols-2 sm:gap-4">
                  <label class="block text-sm font-semibold sm:text-base">
                    First name
                    <input v-model.trim="form.firstName" id="first_name" required maxlength="50" autocomplete="given-name" class="mt-1 w-full border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-[#D90000] focus:ring-2 focus:ring-red-100 sm:py-3" />
                  </label>
                  <label class="block text-sm font-semibold sm:text-base">
                    Last name
                    <input v-model.trim="form.lastName" id="last_name" required maxlength="50" autocomplete="family-name" class="mt-1 w-full border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-[#D90000] focus:ring-2 focus:ring-red-100 sm:py-3" />
                  </label>
                </div>
                <label class="block text-sm font-semibold sm:text-base">
                  Email address
                  <input v-model.trim="form.email" id="email" required type="email" maxlength="254" autocomplete="email" class="mt-1 w-full border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-[#D90000] focus:ring-2 focus:ring-red-100 sm:py-3" placeholder="you@example.com" />
                </label>
                <label class="block text-sm font-semibold sm:text-base">
                  Phone number
                  <input :value="form.phoneNumber" id="phone" required type="tel" inputmode="tel" maxlength="25" autocomplete="tel" pattern="[\d\s+()-]*" class="mt-1 w-full border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-[#D90000] focus:ring-2 focus:ring-red-100 sm:py-3" placeholder="+234 800 000 0000" @input="sanitizePhoneNumber" />
                </label>
                <div class="grid gap-3 sm:grid-cols-2 sm:gap-4">
                  <label class="block text-sm font-semibold sm:text-base">
                    How would you like to help?
                    <select v-model="form.interest" id="interest" class="mt-1 w-full border border-slate-300 bg-white px-3 py-2.5 font-normal outline-none focus:border-[#D90000] focus:ring-2 focus:ring-red-100 sm:py-3">
                      <option value="">Select an area (optional)</option>
                      <option v-for="interest in interests" :key="interest" :value="interest">{{ interest }}</option>
                    </select>
                  </label>
                  <label class="block text-sm font-semibold sm:text-base">
                    Availability
                    <input v-model.trim="form.availability" id="availability" maxlength="200" class="mt-1 w-full border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-[#D90000] focus:ring-2 focus:ring-red-100 sm:py-3" placeholder="e.g. weekends, weekday evenings" />
                  </label>
                </div>
                <p v-if="errorMessage" class="border-l-4 border-[#D90000] bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">{{ errorMessage }}</p>
                <button type="submit" class="w-full bg-[#D90000] px-5 py-3 font-bold text-white disabled:cursor-not-allowed disabled:opacity-60" :disabled="isSubmitting">
                  {{ isSubmitting ? 'Signing up…' : 'Become a volunteer' }}
                </button>
              </form>
            </template>
          </div>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.volunteer-modal-enter-active,
.volunteer-modal-leave-active {
  transition: opacity 200ms ease;
}

.volunteer-modal-enter-active .volunteer-modal__panel,
.volunteer-modal-leave-active .volunteer-modal__panel {
  transition: opacity 200ms ease, transform 200ms ease;
}

.volunteer-modal-enter-from,
.volunteer-modal-leave-to {
  opacity: 0;
}

.volunteer-modal-enter-from .volunteer-modal__panel,
.volunteer-modal-leave-to .volunteer-modal__panel {
  opacity: 0;
  transform: translateY(0.75rem) scale(0.97);
}
</style>
