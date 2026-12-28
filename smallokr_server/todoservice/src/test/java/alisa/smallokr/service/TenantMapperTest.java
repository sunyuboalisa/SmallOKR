package alisa.smallokr.service;
import alisa.smallokr.mapper.*;
import com.alisa.model.UserContext;
import org.junit.jupiter.api.*;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.core.io.ClassPathResource;
import org.mybatis.spring.SqlSessionFactoryBean;
import org.apache.ibatis.session.*;
import static org.junit.jupiter.api.Assertions.*;
import alisa.smallokr.controller.TodoController;
import alisa.smallokr.service.impl.TodoServiceImpl;
import com.alisa.security.ResourceAccess;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.mockito.Mockito.mock;
class TenantMapperTest {
    JdbcTemplate jdbc;SqlSession session;TodoMapper todos;TodoRepeatMapper repeats;
    @BeforeEach void setup() throws Exception {
        var ds=new DriverManagerDataSource("jdbc:h2:mem:"+java.util.UUID.randomUUID()+";MODE=MySQL;DB_CLOSE_DELAY=-1","sa","");jdbc=new JdbcTemplate(ds);
        jdbc.execute("create table tb_todo(todo_id varchar primary key,user_id varchar,todo_name varchar,todo_description varchar,todo_begin_date timestamp,todo_end_date timestamp,todo_status_id varchar,tenant_id varchar)");
        jdbc.execute("create table tb_todo_repeat(todo_repeat_id varchar primary key,todo_id varchar,repeat_id varchar)");
        jdbc.update("insert into tb_todo(todo_id,user_id,todo_name,tenant_id) values('a','same-user','A','tenant-a'),('b','same-user','B','tenant-b')");
        jdbc.update("insert into tb_todo_repeat(todo_repeat_id,todo_id,repeat_id) values('ra','a','daily'),('rb','b','daily')");
        var bean=new SqlSessionFactoryBean();bean.setDataSource(ds);bean.setMapperLocations(new ClassPathResource("alisa/smallokr/mapper/xml/TodoMapper.xml"),new ClassPathResource("alisa/smallokr/mapper/xml/TodoRepeatMapper.xml"));
        session=bean.getObject().openSession(true);todos=session.getMapper(TodoMapper.class);repeats=session.getMapper(TodoRepeatMapper.class);
        var user=new UserContext();user.setUserId("same-user");user.setTenantId("tenant-a");UserContext.set(user);
    }
    @AfterEach void close() {UserContext.remove();session.close();}
    @Test void todoAndRepeatReadsAndDeletesAreTenantScoped() {
        assertEquals(1,todos.findTodoByUser("same-user").size());assertNull(todos.findTodoById("b"));assertNull(repeats.findById("rb"));
        assertTrue(repeats.getRepeats("b").isEmpty());assertFalse(todos.deleteTodo("b"));assertEquals(0,repeats.deleteRepeat(java.util.List.of("rb")));
        assertEquals(1,jdbc.queryForObject("select count(*) from tb_todo_repeat where todo_repeat_id='rb'",Integer.class));
    }
    @Test void duplicateIdsCannotUpdateAnotherTenantsTodo() {
        var todo=new alisa.smallokr.entity.Todo();todo.setId("b");todo.setName("attacked");todo.setUserId("same-user");
        assertThrows(org.apache.ibatis.exceptions.PersistenceException.class, () -> todos.saveTodo(todo));
        assertFalse(todos.updateTodo(todo));
        assertEquals("B",jdbc.queryForObject("select todo_name from tb_todo where todo_id='b'",String.class));
    }

    @Test void draftAndWeekdaysKeepClientGeneratedId() {
        var todo = new alisa.smallokr.entity.Todo();
        todo.setId("0123456789abcdef0123456789abcdef");
        todo.setName("test");
        todo.setUserId("same-user");
        todo.setBeginDate(java.time.LocalDateTime.parse("2026-12-27T16:53"));
        todo.setEndDate(todo.getBeginDate());
        todo.setStatus("0");
        assertTrue(todos.saveTodo(todo));
        assertEquals("test",todos.findTodoById(todo.getId()).getName());
        var days = new java.util.ArrayList<alisa.smallokr.entity.TodoRepeat>();
        for (int i = 1; i <= 7; i++) {
            var day = new alisa.smallokr.entity.TodoRepeat();
            day.setTodoId(todo.getId());
            day.setTodoRepeatId("repeat"+i);
            day.setRepeatId("day"+i);
            days.add(day);
        }
        assertEquals(7,repeats.addOrUpdateRepeat(days));
        todo.setName("edited");
        assertTrue(todos.updateTodo(todo));
        assertEquals("edited",todos.findTodoById(todo.getId()).getName());
        assertEquals(7,repeats.getRepeats(todo.getId()).size());
        todo.setUserId("another-user");
        assertFalse(todos.updateTodo(todo));
    }

    @Test void createFromDesktopThenAttachSevenDays() throws Exception {
        var service = new TodoServiceImpl();
        ReflectionTestUtils.setField(service, "todoMapper", todos);
        ReflectionTestUtils.setField(service, "todoRepeatMapper", repeats);
        var controller = new TodoController();
        ReflectionTestUtils.setField(controller, "todoService", service);
        ReflectionTestUtils.setField(controller, "access", new TodoAccess(todos, repeats, mock(ResourceAccess.class)));
        var mvc = MockMvcBuilders.standaloneSetup(controller).build();
        String id = "1234567890abcdef1234567890abcdef";
        String body = """
            {"id":"%s","name":"test","description":"","status":0,
             "beginDate":"2026-12-27 16:53:00","endDate":"2026-12-27 16:53:00"}
            """.formatted(id);
        mvc.perform(post("/api/v1/todo/add").contentType("application/json").content(body))
            .andExpect(status().isOk()).andExpect(jsonPath("$.data").value(true));
        assertEquals("same-user", todos.findTodoById(id).getUserId());
        String days = java.util.stream.IntStream.rangeClosed(1,7)
            .mapToObj(i -> "{\"todoId\":\""+id+"\",\"repeatId\":\"day"+i+"\"}")
            .collect(java.util.stream.Collectors.joining(",", "[", "]"));
        mvc.perform(post("/api/v1/todo/addRepeat").contentType("application/json").content(days))
            .andExpect(status().isOk()).andExpect(jsonPath("$.data").value(7));
        assertEquals(7,repeats.getRepeats(id).size());
    }
}
