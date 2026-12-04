<script setup lang="ts">
const props = defineProps({
  eventId: {
    type: String,
    required: true,
  },
  eventTitle: {
    type: String,
    default: '',
  },
  deadline: {
    type: String,
    default: null,
  },
  capacity: {
    type: Number,
    default: null,
  },
});

const form = reactive({
  fullName: '',
  email: '',
  phoneNumber: '',
  organization: '',
  role: '',
  notes: '',
});

const isSubmitting = ref(false);
const success = ref(false);
const errorMessage = ref('');
const emailNotice = ref('');

const isClosed = computed(() => {
  if (!props.deadline) return false;
  return new Date(props.deadline).getTime() < Date.now();
});

const deadlineLabel = computed(() => {
  if (!props.deadline) return '';
  return new Date(props.deadline).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
});

const sanitizePhoneNumber = (event: Event) => {
  const input = event.target as HTMLInputElement;
  const phoneNumber = input.value.replace(/[^\d+\s()-]/g, '');

  input.value = phoneNumber;
  form.phoneNumber = phoneNumber.trim();
};

const submit = async () => {
  errorMessage.value = '';
  isSubmitting.value = true;

  try {
    const result = await $fetch<{ emailNotice?: string }>(`/api/events/${encodeURIComponent(props.eventId)}/register`, {
      method: 'POST',
      body: {
        fullName: form.fullName,
        email: form.email,
        phoneNumber: form.phoneNumber,
        organization: form.organization,
        role: form.role,
        notes: form.notes,
      },
    });

    success.value = true;
    emailNotice.value = result.emailNotice || '';
  } catch (error: any) {
    errorMessage.value = error?.data?.statusMessage || 'We could not save your registration. Please try again.';
  } finally {
    isSubmitting.value = false;
  }
};
</script>

<template>
  <section class="w-full bg-[#F5F5F5] py-10 flex flex-col items-center">
    <div class="w-full max-w-[50em] px-2">
      <div class="border-solid border-[2px] border-[#D90000] bg-white p-4 sm:p-6 md:p-8">
        <template v-if="success">
          <h2 class="text-2xl font-bold text-[#D90000]">You are registered!</h2>
          <p class="mt-3 text-gray-700">
            Thank you for registering{{ eventTitle ? ` for ${eventTitle}` : '' }}. We have saved your details and will send updates before the event.
          </p>
          <p v-if="emailNotice" class="mt-4 border-l-4 border-[#D90000] bg-red-50 px-4 py-3 text-sm text-red-800">{{ emailNotice }}</p>
        </template>

        <template v-else>
          <h2 class="text-2xl font-bold text-[#D90000]">Register to attend</h2>
          <p class="mt-2 text-gray-600">
            Reserve your place{{ eventTitle ? ` for ${eventTitle}` : '' }}.
            <span v-if="deadlineLabel"> Registration closes {{ deadlineLabel }}.</span>
            <span v-if="capacity"> Limited to {{ capacity }} attendees.</span>
          </p>

          <div v-if="isClosed" class="mt-6 rounded border-l-4 border-[#D90000] bg-red-50 px-4 py-3 text-sm text-red-800">
            Registration for this event has closed. Please contact us if you would still like to attend.
          </div>

          <form v-else class="mt-6 space-y-4" @submit.prevent="submit">
            <div class="grid gap-4 sm:grid-cols-2">
              <label class="block font-semibold">
                Full name
                <input v-model.trim="form.fullName" required maxlength="120" autocomplete="name" class="mt-1 w-full border border-slate-300 px-3 py-3 font-normal outline-none focus:border-[#D90000] focus:ring-2 focus:ring-red-100" />
              </label>
              <label class="block font-semibold">
                Email address
                <input v-model.trim="form.email" required type="email" maxlength="254" autocomplete="email" class="mt-1 w-full border border-slate-300 px-3 py-3 font-normal outline-none focus:border-[#D90000] focus:ring-2 focus:ring-red-100" placeholder="you@example.com" />
              </label>
            </div>

            <div class="grid gap-4 sm:grid-cols-2">
              <label class="block font-semibold">
                Phone number
                <input :value="form.phoneNumber" type="tel" inputmode="tel" maxlength="25" autocomplete="tel" pattern="[\d\s+()-]*" class="mt-1 w-full border border-slate-300 px-3 py-3 font-normal outline-none focus:border-[#D90000] focus:ring-2 focus:ring-red-100" placeholder="+234 800 000 0000" @input="sanitizePhoneNumber" />
              </label>
              <label class="block font-semibold">
                Organisation
                <input v-model.trim="form.organization" maxlength="160" class="mt-1 w-full border border-slate-300 px-3 py-3 font-normal outline-none focus:border-[#D90000] focus:ring-2 focus:ring-red-100" placeholder="Company, school or community" />
              </label>
            </div>

            <label class="block font-semibold">
              Role or focus
              <input v-model.trim="form.role" maxlength="120" class="mt-1 w-full border border-slate-300 px-3 py-3 font-normal outline-none focus:border-[#D90000] focus:ring-2 focus:ring-red-100" placeholder="e.g. student, founder, developer" />
            </label>

            <label class="block font-semibold">
              Anything we should know?
              <textarea v-model.trim="form.notes" maxlength="1000" rows="3" class="mt-1 w-full resize-none border border-slate-300 px-3 py-3 font-normal outline-none focus:border-[#D90000] focus:ring-2 focus:ring-red-100" placeholder="Optional" />
            </label>

            <p v-if="errorMessage" class="border-l-4 border-[#D90000] bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">{{ errorMessage }}</p>

            <button type="submit" class="w-full bg-[#D90000] px-5 py-3 font-bold text-white disabled:cursor-not-allowed disabled:opacity-60" :disabled="isSubmitting">
              {{ isSubmitting ? 'Registering…' : 'Register to attend' }}
            </button>
          </form>
        </template>
      </div>
    </div>
  </section>
</template>
